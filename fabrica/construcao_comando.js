// Operação Marte Zero · "Como se constrói o MÓDULO DE COMANDO em Marte?" — cena da obra para o construcao.js.
// Usa só as primitivas do motor de lá (faces, caixas, vigas, colonos, FX) e se registra em OBRAS.comando.
// Animações todas próprias deste vídeo (máquinas podem repetir em outros vídeos; as cenas não).
//
// Etapas (obra contada nos eps. 8 a 10, colonia.json → modulo-comando):
//   1 escavadeira de tambor de caçambas: 2 faixas, a terra voa pela lança e vira um muro contra o vento
//   2 robô de torque com braço giratório: anda pelo meio e enrosca 6 estacas (3 de cada lado); 4 vigas erguidas
//     pelos colonos; o piso desenrolado como um tapete de aço
//   3 aranha de carga de 6 patas: leva os arcos de dois em dois por cima da obra e baixa um por um
//   4 casco blindado: plataforma de tesoura, 18 placas; depois as paredes das pontas
//   5 janelas de vidro triplo · 6 sala de controle (cabo da Fazenda Solar, telas) · 7 cúpula do telescópio (Dra. Lia)
//   à noite: fila na porta e a Terra pela ocular.
//
// Regras desta versão (pedido do dono, 05/12/2026): nada aparece ou some do nada (tudo já está no canteiro e volta
// para a vaga), colonos andam com velocidade e aceleração e contornam o módulo, pés na malha do chão, câmera
// suavizada no tempo (sem cortes de close).
(function () {
  // ---------------------------------------------------------------- medidas
  const Z0 = 0.55;                                              // altura do platô depois da escavação
  const LY = [-1.2, 1.2], LX0 = -3.4, LX1 = 3.6, RU = 1.2, FR = 1.05;   // faixas da escavadeira
  const BERMA_Y = 4.45;
  const ZB = Z0 + 0.22, ZD = ZB + 0.08;                        // topo das vigas e do piso
  const DX0 = -2.0, DX1 = 2.0, DY = 1.55;                       // piso
  const RA = 1.45, RC = RA + 0.05;                              // raio dos arcos e do casco
  const XC0 = -1.84, XC1 = 1.84;                                // paredes das pontas (porta −x, janelas +x)
  const JAN = [[-0.95, -0.45], [-0.25, 0.25], [0.45, 0.95]], JZ0 = ZD + 0.42, JZ1 = ZD + 0.86;
  const CABO = [[5.3, -2.4], [3.0, -1.05], [XC1 + 0.04, -1.05]];
  const DOMO = [0.72, 0], DR = 0.42, ZR = ZD + RC + 0.06;
  const ESC_PARK = [-4.6, 3.2];
  const ROB_PARK0 = [-4.4, -3.4], ROB_PARK1 = [3.4, -3.6];
  const PLAT_PARK = [-3.2, -3.3];
  const PILHA_PL = [3.6, 2.7];                                  // pilha de placas do casco
  const ARANHA_X = -5.3, ZAR = ZD + 2.75, ZAR_AGACHA = 2.35;    // aranha estacionada (agachada) e de pé
  const ROLO0 = [0, -3.6], ROLO_L = 2.9;                        // rolo do piso, deitado ao longo de x
  const NJ = 6, PLACAS = 18;
  const E = (id) => OB.etapas.find((e) => e.id === id);
  const lerp3 = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)];
  const dist2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const bump = (k, a, b, w = 0.08) => suave3((k - a) / w) * (1 - suave3((k - b) / w));
  const angN = (a) => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const angLerp = (a, b, k) => a + angN(b - a) * clamp(k);
  let S = null;
  const mixHex = (a, b, k) => { const c = mistCor(a, b, k).match(/\d+/g).map((x) => (+x).toString(16).padStart(2, '0')); return '#' + c.join(''); };

  // ---------------------------------------------------------------- caminhos (posição + direção por distância)
  function caminho(pts) {
    const seg = [];
    let tot = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = dist2(pts[i], pts[i + 1]); seg.push({ a: pts[i], b: pts[i + 1], l, d0: tot }); tot += l; }
    const ang = (s) => Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
    return {
      L: tot,
      em(d) {
        d = clamp(d, 0, tot);
        let i = seg.findIndex((s) => d <= s.d0 + s.l);
        if (i < 0) i = seg.length - 1;
        const s = seg[i], f = s.l ? (d - s.d0) / s.l : 0, R = 0.35;
        let dir = ang(s);
        if (i > 0 && d - s.d0 < R) dir = angLerp(ang(seg[i - 1]), dir, 0.5 + 0.5 * (d - s.d0) / R);
        if (i < seg.length - 1 && s.d0 + s.l - d < R) dir = angLerp(dir, ang(seg[i + 1]), 0.5 - 0.5 * (s.d0 + s.l - d) / R);
        return { x: lerp(s.a[0], s.b[0], f), y: lerp(s.a[1], s.b[1], f), dir };
      },
    };
  }

  // ---------------------------------------------------------------- 1. escavadeira: trajeto e terreno cortado
  const RETA = LX1 - LX0, CURVA = Math.PI * RU, PARK_ARCO = Math.PI / 2 * RU, PARK_RETA = 0.8;
  const ESC_L = 2 * RETA + CURVA + PARK_ARCO + PARK_RETA;
  function escavadeiraEm(d) {   // d = distância andada
    d = clamp(d, 0, ESC_L);
    if (d <= RETA) return { x: LX0 + d, y: LY[0], dir: 0, faixa: 0, frente: LX0 + d + FR, ida: true, anda: d };
    d -= RETA;
    if (d <= CURVA) { const th = -Math.PI / 2 + d / RU; return { x: LX1 + Math.cos(th) * RU, y: Math.sin(th) * RU, dir: d / RU, faixa: 0, frente: null, anda: RETA + d }; }
    d -= CURVA;
    if (d <= RETA) return { x: LX1 - d, y: LY[1], dir: Math.PI, faixa: 1, frente: LX1 - d - FR, ida: false, anda: RETA + CURVA + d };
    d -= RETA;
    const a0 = 2 * RETA + CURVA;
    if (d <= PARK_ARCO) { const th = -Math.PI / 2 - d / RU; return { x: LX0 + Math.cos(th) * RU, y: LY[1] + RU + Math.sin(th) * RU, dir: th - Math.PI / 2, faixa: 2, frente: null, anda: a0 + d }; }
    d -= PARK_ARCO;
    return { x: ESC_PARK[0], y: LY[1] + RU + d, dir: Math.PI / 2, faixa: 2, frente: null, anda: a0 + PARK_ARCO + d };
  }
  // 0..1; as pontas de cada faixa atrás do ponto de partida já vêm cortadas (não há corte que apareça do nada)
  function cortado(x, y) {
    if (!S) return 0;
    const lim = 1 - suave3((Math.abs(y) - 2.3) / 0.45);
    if (lim <= 0) return 0;
    const j = y < 0 ? 0 : 1, pre = j === 0 ? suave3((LX0 + FR - x) / 0.35 + 0.5) : suave3((x - (LX1 - FR)) / 0.35 + 0.5);
    const g = S.escG;
    let c;
    if (j < g.faixa) c = 1;
    else if (j > g.faixa) c = 0;
    else if (g.frente == null) c = 1;
    else c = g.ida ? suave3((g.frente - x) / 0.35 + 0.5) : suave3((x - g.frente) / 0.35 + 0.5);
    return Math.max(c, pre) * lim;
  }
  const dentroPl = (x, y) => 1 - suave3((Math.hypot(x * 0.8, y * 1.05) - 3.3) / 1.2);
  const chao = (x, y) => lerp(alturaBruta(x, y), Z0, dentroPl(x, y) * cortado(x, y));
  // altura NA MALHA desenhada (triângulos de 0,5): pés e máquinas ficam rente ao que se vê
  const ST = 0.5;
  function zMalha(x, y) {
    const i = Math.floor((x + T) / ST), j = Math.floor((y + T) / ST);
    const x0 = -T + i * ST, y0 = -T + j * ST, fx = (x - x0) / ST, fy = (y - y0) / ST;
    const a = chao(x0, y0), c = chao(x0 + ST, y0 + ST);
    if (fx >= fy) { const b = chao(x0 + ST, y0); return a + (b - a) * fx + (c - b) * fy; }
    const d = chao(x0, y0 + ST); return a + (c - d) * fx + (d - a) * fy;
  }
  const noPiso = (x, y) => S && x > DX0 && x < S.piso && Math.abs(y) < DY;
  const zc = (x, y) => (noPiso(x, y) ? ZD : zMalha(x, y));

  // ---------------------------------------------------------------- cronogramas (montados uma vez por vídeo)
  let PLANO = null;
  function plano() {
    if (PLANO && PLANO.ob === OB) return PLANO;
    const P = { ob: OB };
    // --- 2. robô de torque
    const es = E('estacas'), VR = 1.6;
    const IN = caminho([ROB_PARK0, [-2.6, -1.8], [-1.9, -1.0], [-1.6, 0]]);
    const OUT = caminho([[1.6, 0], [2.1, -0.9], [2.15, -1.75], ROB_PARK1]);
    const R = [];
    let t = es.ini + 0.3, psi = Math.PI;
    const add = (dur, o) => { R.push({ t0: t, t1: t + dur, ...o }); t += dur; };
    add(IN.L / VR, { tipo: 'anda', cam: IN });
    const ordem = [], paradas = [-1.6, 0, 1.6];
    paradas.forEach((x, n) => {
      if (n) add(1.6 / VR, { tipo: 'anda', cam: caminho([[paradas[n - 1], 0], [x, 0]]) });
      (n === 1 ? [1, -1] : [-1, 1]).forEach((ly) => {
        const alvo = ly < 0 ? 1.5 * Math.PI : 2.5 * Math.PI;
        if (Math.abs(alvo - psi) > 1e-3) { add(Math.abs(alvo - psi) > 2 ? 0.55 : 0.4, { tipo: 'gira', psi0: psi, psi1: alvo }); psi = alvo; }
        ordem.push([x, ly * 1.3]);
        add(0.35, { tipo: 'pega', est: ordem.length - 1 });
        add(0.95, { tipo: 'rosca', est: ordem.length - 1 });
      });
    });
    add(0.4, { tipo: 'gira', psi0: psi, psi1: 3 * Math.PI });
    const outIni = t;
    add(OUT.L / VR, { tipo: 'anda', cam: OUT });
    P.robo = { seg: R, ordem, IN, OUT, fim: t };
    // --- vigas (equipes: B = i2,i3 · A = i0,i1), na ordem B0(B), B1(A), B2(B), B3(A)
    const VIGAS = [
      { dei: [0, -2.7], th0: 0, fin: [0, -1.3], th1: 0, meia: 1.75, eq: 'B' },
      { dei: [0, 2.7], th0: 0, fin: [0, 1.3], th1: 0, meia: 1.75, eq: 'A' },
      { dei: [0, -3.25], th0: 0, fin: [-1.6, 0], th1: Math.PI / 2, meia: 1.15, eq: 'B' },
      { dei: [0, 3.25], th0: 0, fin: [1.6, 0], th1: Math.PI / 2, meia: 1.15, eq: 'A' },
    ];
    let tv = outIni + 1.2;
    VIGAS.forEach((v) => { v.t0 = tv; v.t1 = tv + 1.4; tv += 1.5; });
    P.vigas = VIGAS;
    // --- piso: rolo erguido (vira de x para y) e desenrolado
    P.rolo = { t0: tv + 1.5, t1: tv + 3.1, t2: tv + 5.5 };
    // --- 3. aranha: levanta, 2 viagens (2 arcos por vez), agacha
    const ar = E('arcos'), fixo = 0.8 + 0.6 + 1.6 + 1.2 + 0.6 + 1.6 + 1.2 + 0.8;
    const viag = [[ARANHA_X, 1.2], [1.2, -5.2], [-5.2, -1.2], [-1.2, ARANHA_X]];
    const andar = viag.reduce((s, [a, b]) => s + Math.abs(b - a), 0);
    const VA = andar / Math.max(4, ar.fim - ar.ini - 0.6 - fixo);
    const A = [];
    t = ar.ini + 0.2;
    const addA = (dur, o) => { A.push({ t0: t, t1: t + dur, ...o }); t += dur; };
    const anda = (n, par) => addA(Math.abs(viag[n][1] - viag[n][0]) / VA, { tipo: 'anda', de: viag[n][0], ate: viag[n][1], par });
    addA(0.8, { tipo: 'levanta' });
    addA(0.6, { tipo: 'ergue', par: 0 }); anda(0, 0); addA(1.6, { tipo: 'baixa', par: 0 }); addA(1.2, { tipo: 'aperta', par: 0 }); anda(1, -1);
    addA(0.6, { tipo: 'ergue', par: 1 }); anda(2, 1); addA(1.6, { tipo: 'baixa', par: 1 }); addA(1.2, { tipo: 'aperta', par: 1 }); anda(3, -1);
    addA(0.8, { tipo: 'agacha' });
    P.aranha = A;
    // --- 4. casco: plataforma e 18 placas; depois as paredes das pontas
    const ca = E('casco'), C = [];
    const vaga = (n) => {   // onde a plataforma fica para a placa n (lado +y: vãos −x→+x; lado −y: volta)
      const lado = n < 9 ? 1 : -1, m = n < 9 ? n : n - 9;
      const b = lado > 0 ? Math.floor(m / 3) : 2 - Math.floor(m / 3), j = lado > 0 ? m % 3 : 5 - (m % 3);
      const am = ((j + 0.5) / NJ) * Math.PI;
      return { x: -1.2 + b * 1.2, y: lado * 2.15, zTopo: ZD + Math.sin(am) * RC - 1.05, b, j, lado };
    };
    P.vaga = vaga;
    const ida = caminho([PLAT_PARK, [-2.7, -2.2], [-2.7, 2.15], [-1.2, 2.15]]);
    const volta = caminho([[1.2, 2.15], [2.75, 2.15], [2.75, -2.15], [1.2, -2.15]]);
    const fim = caminho([[-1.2, -2.15], [-2.7, -2.2], PLAT_PARK]);
    let tc = ca.ini + 0.2;
    const addC = (dur, o) => { C.push({ t0: tc, t1: tc + dur, ...o }); tc += dur; };
    addC(2.6, { tipo: 'anda', cam: ida });
    const placaT = [];
    for (let n = 0; n < PLACAS; n++) {
      if (n === 9) addC(2.8, { tipo: 'anda', cam: volta, de: 8, ate: 9 });
      addC(0.3, { tipo: 'sobe', de: n ? n - 1 : -1, ate: n });
      addC(0.45, { tipo: 'placa', n });
      placaT[n] = tc;
    }
    const fimPlacas = tc;
    addC(0.5, { tipo: 'desce' });
    addC(fim.L / 2.2, { tipo: 'anda', cam: fim });
    P.casco = { seg: C, placaT, paredes: [fimPlacas + 0.2, fimPlacas + 2.4], desceFim: fimPlacas + 0.5, embarque: ca.ini + 1.0 };
    // --- telescópio (segundos dentro da etapa)
    P.tel = { fecha: [4.8, 7.6], fresta: [7.8, 8.6], tubo: [8.8, 12.0], festa: 12.2 };
    PLANO = P;
    return P;
  }
  const fracSeg = (s, tc) => clamp((tc - s.t0) / (s.t1 - s.t0));

  // ---------------------------------------------------------------- estado da obra no tempo tc
  function estado(tc) {
    const P = plano(), s = { tc };
    const Ee = Object.fromEntries(OB.etapas.map((e) => [e.id, e]));
    const k = (id) => (Ee[id] ? clamp((tc - Ee[id].ini) / (Ee[id].fim - Ee[id].ini)) : 0);
    // 1. escavadeira (parada no começo até a etapa; estacionada depois)
    const ke = k('escavar');
    s.escD = clamp((ke - 0.04) / 0.92) * ESC_L;
    s.escG = escavadeiraEm(s.escD);
    s.escTrab = ke > 0.04 && ke < 0.96 && s.escG.frente != null;
    s.berma = clamp(s.escD / (2 * RETA + CURVA));
    // 2. robô e estacas
    const R = P.robo;
    let pos = { ...R.IN.em(0) }, psi = Math.PI, d = 0, sgAtivo = null;
    const est = R.ordem.map(() => ({ f: 'costas', q: 0 }));
    for (const sg of R.seg) {
      if (tc < sg.t0) break;
      const q = fracSeg(sg, tc), ativo = tc < sg.t1;
      if (sg.tipo === 'anda') { pos = sg.cam.em(suave3(q) * sg.cam.L); d += suave3(q) * sg.cam.L; }
      else if (sg.tipo === 'gira') psi = lerp(sg.psi0, sg.psi1, suave3(q));
      else if (sg.tipo === 'pega') est[sg.est] = { f: ativo ? 'pega' : 'mastro', q };
      else if (sg.tipo === 'rosca') est[sg.est] = { f: ativo ? 'rosca' : 'pronta', q };
      if (ativo) { sgAtivo = sg; break; }
    }
    s.robo = { ...pos, psi, d, est, sg: sgAtivo };
    // vigas e piso
    s.vigas = P.vigas.map((v) => clamp((tc - v.t0) / (v.t1 - v.t0)));
    const rl = P.rolo;
    s.roloErg = clamp((tc - rl.t0) / (rl.t1 - rl.t0));
    s.roloDes = clamp((tc - rl.t1) / (rl.t2 - rl.t1));
    s.rolo = poseRolo(s.roloErg, s.roloDes);
    s.piso = s.roloDes > 0 ? s.rolo.c[0] : DX0;
    // 3. aranha
    const A = { x: ARANHA_X, agacha: 1, d: 0, dir: 1, pares: [0, 0], parZ: [null, null], fase: null, par: -1, carrega: -1, baixa: 0 };
    for (const sg of P.aranha) {
      if (tc < sg.t0) break;
      const q = fracSeg(sg, tc), ativo = tc < sg.t1, e = suave3(q);
      if (sg.tipo === 'levanta') A.agacha = 1 - e;
      else if (sg.tipo === 'agacha') A.agacha = e;
      else if (sg.tipo === 'ergue') { A.parZ[sg.par] = e; A.par = sg.par; }
      else if (sg.tipo === 'anda') { A.x = lerp(sg.de, sg.ate, e); A.d += Math.abs(sg.ate - sg.de) * e; A.dir = Math.sign(sg.ate - sg.de) || 1; A.carrega = sg.par; }
      else if (sg.tipo === 'baixa') { A.baixa = q; A.par = sg.par; if (!ativo) A.pares[sg.par] = 1; }
      else if (sg.tipo === 'aperta') { A.pares[sg.par] = ativo ? 1 : 2; A.par = sg.par; }
      if (ativo) { A.fase = sg.tipo; A.faseQ = q; break; }
    }
    s.aranha = A;
    // 4. casco
    const C = P.casco;
    s.placas = 0; s.chegando = -1; s.chegQ = 0;
    const pl = { x: PLAT_PARK[0], y: PLAT_PARK[1], zTopo: null, baixa: 1 };
    for (const sg of C.seg) {
      if (tc < sg.t0) break;
      const q = fracSeg(sg, tc), ativo = tc < sg.t1, e = suave3(q);
      if (sg.tipo === 'anda') { const p = sg.cam.em(e * sg.cam.L); pl.x = p.x; pl.y = p.y; if (sg.de != null) pl.zTopo = lerp(P.vaga(sg.de).zTopo, P.vaga(sg.ate).zTopo, e); }
      else if (sg.tipo === 'sobe') {
        const b = P.vaga(sg.ate);
        if (sg.de < 0) { pl.zTopo = b.zTopo; pl.baixa = 1 - e; pl.x = b.x; pl.y = b.y; }
        else { const a = P.vaga(sg.de); if (a.lado === b.lado) { pl.x = lerp(a.x, b.x, e); pl.y = b.y; } pl.zTopo = lerp(a.zTopo, b.zTopo, e); pl.baixa = 0; }
      } else if (sg.tipo === 'placa') { s.chegando = sg.n; s.chegQ = q; if (!ativo) s.placas = sg.n + 1; }
      else if (sg.tipo === 'desce') pl.baixa = e;
      if (ativo) break;
    }
    s.plat = pl;
    s.placaT = C.placaT;
    s.paredes = clamp((tc - C.paredes[0]) / (C.paredes[1] - C.paredes[0]));
    // 5. janelas · 6. painel
    const kj = k('janelas');
    s.vidro = [0, 1, 2].map((i) => clamp((kj - 0.08 - i * 0.24) / 0.2));
    const kp = k('painel');
    s.cabo = clamp(kp / 0.34);
    s.ligado = kp > 0.38;
    s.telas = clamp((kp - 0.45) / 0.45) * 6;
    s.acesas = [0, 1, 2].map((i) => (s.telas > 1 + i * 2 ? 1 : 0));
    // 7. telescópio (segundos dentro da etapa)
    const et = Ee.telescopio, st = et ? tc - et.ini : -1, T7 = P.tel;
    s.cupula = clamp((st - T7.fecha[0]) / (T7.fecha[1] - T7.fecha[0]));
    s.abre = clamp((st - T7.fresta[0]) / (T7.fresta[1] - T7.fresta[0]));
    s.tel = clamp((st - T7.tubo[0]) / (T7.tubo[1] - T7.tubo[0]));
    s.lia = et && tc >= et.ini ? liaEm(st) : null;
    // noite
    const kn = k('terra');
    s.noite = Ee.terra && tc >= Ee.terra.ini ? clamp((tc - Ee.terra.ini) / 2.2) * 0.75 : 0;
    s.ocular = Ee.terra && tc >= Ee.terra.ini && tc < Ee.terra.fim ? clamp((kn - 0.3) / 0.08) * (1 - clamp((kn - 0.94) / 0.05)) : 0;
    s.foco = clamp((kn - 0.4) / 0.3);
    s.feixe = s.noite > 0 ? 0.35 + 0.4 * s.foco : 0;
    s.portaAberta = s.noite > 0.3 || !!(s.lia && s.lia.porta);
    return s;
  }
  function poseRolo(erg, des) {   // centro, eixo e raio do rolo do piso
    const r0 = 0.26, rf = 0.08;
    const ini = [ROLO0[0], ROLO0[1], zMalha(ROLO0[0], ROLO0[1]) + r0], fimE = [DX0 + 0.15, 0, ZD + r0];
    if (des <= 0) {
      const e = suave3(erg), c = lerp3(ini, fimE, e), th = e * Math.PI / 2;
      c[2] += Math.sin(e * Math.PI) * 0.45;
      return { c, eixo: [Math.cos(th), Math.sin(th), 0], r: r0, giro: 0 };
    }
    const e = suave3(des), x = lerp(DX0 + 0.15, DX1 - 0.05, e), r = lerp(r0, rf, Math.sqrt(e));
    return { c: [x, 0, ZD + r], eixo: [0, 1, 0], r, giro: (x - DX0) / 0.2 };
  }
  // Dra. Lia: sai pela porta, sobe a escada da parede −x e anda pelo teto até a cúpula
  const roofZ = (y) => ZD + Math.sqrt(Math.max(0, RC * RC - y * y));
  const ESC_Y = 0.95, LIA_FIM = [DOMO[0] - 0.78, 0];
  const LIA_CHAO = caminho([[XC0 - 0.4, 0], [XC0 - 0.4, ESC_Y], [XC0 - 0.22, ESC_Y]]);
  function liaEm(st) {
    if (st < 0.5) { const e = suave3(st / 0.5); return { x: lerp(XC0 + 0.1, XC0 - 0.4, e), y: 0, z: null, a: 'andar', o: Math.PI, passo: e * 0.5, porta: true }; }
    if (st < 1.5) { const e = suave3((st - 0.5) / 1.0), p = LIA_CHAO.em(e * LIA_CHAO.L); return { x: p.x, y: p.y, z: null, a: 'andar', o: p.dir, passo: 0.5 + e * LIA_CHAO.L, porta: st < 1.0 }; }
    const zt = ZD + Math.sqrt(RC * RC - ESC_Y * ESC_Y);
    if (st < 3.0) { const e = (st - 1.5) / 1.5; return { x: XC0 - 0.22, y: ESC_Y, z: null, zEsc: e, zt, a: 'andar', o: 0, passo: 1.5 + e * 1.2 }; }
    if (st < 3.5) { const e = suave3((st - 3.0) / 0.5); return { x: lerp(XC0 - 0.22, XC0 + 0.3, e), y: ESC_Y, z: lerp(zt, roofZ(ESC_Y), e), a: 'andar', o: 0, passo: 2.7 + e * 0.5 }; }
    if (st < 4.8) {
      const e = suave3((st - 3.5) / 1.3), x = lerp(XC0 + 0.3, LIA_FIM[0], e), y = lerp(ESC_Y, 0, e);
      return { x, y, z: roofZ(y), a: 'andar', o: Math.atan2(-ESC_Y, LIA_FIM[0] - XC0 - 0.3), passo: 3.2 + e * 2.2 };
    }
    return { x: LIA_FIM[0], y: 0, z: roofZ(0), a: null, o: 0, passo: 0 };
  }

  // ---------------------------------------------------------------- chão, muro
  function chaoG() {
    for (let x = -T; x < T - 1e-6; x += ST) for (let y = -T; y < T - 1e-6; y += ST) {
      const a = [x, y, chao(x, y)], b = [x + ST, y, chao(x + ST, y)], c = [x + ST, y + ST, chao(x + ST, y + ST)], d = [x, y + ST, chao(x, y + ST)];
      const cx = x + ST / 2, cy = y + ST / 2, v = hash(Math.floor(cx * 2), Math.floor(cy * 2), 2), p = cortado(cx, cy) * dentroPl(cx, cy);
      const risco = Math.floor((cx + 10) / 0.5) % 2;   // marcas do tambor no chão cortado
      const cor = p > 0.8 ? (risco ? '#c98a5e' : '#c2845a') : p > 0.3 ? '#c06e47'
        : v < 0.33 ? '#c4643c' : v < 0.66 ? '#bb5a35' : '#cc6d43';
      face([a, b, c], cor, { fundo: true }); face([a, c, d], cor, { fundo: true });
    }
    const camadas = [[0, -0.5, '#a24c30'], [-0.5, -1.4, '#7e3a26'], [-1.4, -2.6, '#5e2c1b']];
    const borda = (p, q) => {
      face([[p[0], p[1], camadas[0][1]], [q[0], q[1], camadas[0][1]], [q[0], q[1], chao(q[0], q[1])], [p[0], p[1], chao(p[0], p[1])]], camadas[0][2], { fundo: true });
      for (const [z0, z1, cor] of camadas.slice(1)) face([[p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], [p[0], p[1], z0]], cor, { fundo: true });
    };
    for (let i = -T; i < T - 1e-6; i += ST) { borda([i + ST, T], [i, T]); borda([i, -T], [i + ST, -T]); borda([T, i], [T, i + ST]); borda([-T, i + ST], [-T, i]); }
    for (let i = 0; i < 18; i++) {   // pedras longe da obra e das vagas das máquinas
      const x = -T + 0.5 + hash(i, 1, 4) * (2 * T - 1), y = -T + 0.5 + hash(i, 2, 4) * (2 * T - 1);
      if (Math.hypot(x * 0.8, y * 1.05) < 4.7 || Math.abs(y - BERMA_Y) < 0.9 || x < -4.0 || dist2([x, y], CABO[0]) < 1) continue;
      const s = 0.12 + hash(i, 3, 4) * 0.24, z = zMalha(x, y);
      obox([x, y, z + s * 0.5], [s, s * 0.35, 0], [-s * 0.3, s * 0.8, 0], [0, 0, s * 0.6], '#8f4129', { topo: '#a85a3a' });
    }
  }
  function berma(k) {
    if (k <= 0) return;
    for (let x = -3.5; x < 3.5 - 1e-6; x += 0.5) {
      const h = (0.4 + 0.16 * hash(Math.round(x * 2), 1, 8)) * clamp(k * 1.25 - Math.abs(x + 0.25) / 3.5 * 0.25);
      if (h <= 0.01) continue;
      const z0 = (zMalha(x, BERMA_Y) + zMalha(x + 0.5, BERMA_Y)) / 2 - 0.05, y = BERMA_Y, A = (xx, dy, zz) => [xx, y + dy, zz];
      const p = [A(x, -0.5, z0), A(x + 0.5, -0.5, z0), A(x + 0.5, -0.16, z0 + h), A(x, -0.16, z0 + h)];
      const q = [A(x, 0.5, z0), A(x + 0.5, 0.5, z0), A(x + 0.5, 0.16, z0 + h), A(x, 0.16, z0 + h)];
      face(p, '#b0643c', { n: norma([0, -h, 0.34]) }); face([q[1], q[0], q[3], q[2]], '#9a5432', { n: norma([0, h, 0.34]) });
      face([p[3], p[2], q[2], q[3]], '#c4714a', { n: [0, 0, 1] });
      face([p[0], p[3], q[3], q[0]], '#a85a3a', { n: [-1, 0, 0] }); face([p[1], q[1], q[2], p[2]], '#a85a3a', { n: [1, 0, 0] });
    }
  }

  // ---------------------------------------------------------------- 1. escavadeira de tambor
  function escavadeira(g, t, trabalha) {
    const c = Math.cos(g.dir), s = Math.sin(g.dir);
    const z = (zMalha(g.x - c * 0.45, g.y - s * 0.45) + zMalha(g.x + c * 0.25, g.y + s * 0.25)) / 2;
    const L = local([g.x, g.y, z], g.dir), { u, v, at } = L;
    for (const lado of [-0.44, 0.44]) esteira(L, -0.15, lado, 1.1, 0.26, g.anda);
    obox(at(-0.15, 0, 0.42), mul(u, 0.5), mul(v, 0.38), [0, 0, 0.14], '#00b8a9', { topo: '#3fd0c9' });
    obox(at(-0.62, 0, 0.62), mul(u, 0.06), mul(v, 0.34), [0, 0, 0.1], '#2a2140');
    obox(at(-0.42, -0.2, 0.72), mul(u, 0.17), mul(v, 0.15), [0, 0, 0.16], '#eef0f8', { topo: '#c9ced9' });
    obox(at(-0.24, -0.2, 0.76), mul(u, 0.01), mul(v, 0.12), [0, 0, 0.09], '#3fd0c9', { emis: true });
    operador(at(-0.44, -0.2, 0.56), g.dir, '#3f8efc');
    for (const b of [-0.3, 0.3]) viga(at(0.2, b, 0.6), at(0.95, b * 2, 0.44), 0.09, '#ffc83d', { topo: '#ffd86a' });
    const giro = trabalha ? t * 3.2 : 0.4, Rw = 0.36, W0 = at(1.05, 0, 0.4);
    cilindro(at(1.05, -0.66, 0.4), at(1.05, 0.66, 0.4), 0.26, 10, '#6b6f86', { tampa: '#9aa0b5', lados: (i) => (i % 2 ? '#6b6f86' : '#4a4466') });
    for (const vv of [-0.36, 0.36]) for (let i = 0; i < 8; i++) {
      const a = giro + (i / 8) * Math.PI * 2 + (vv > 0 ? 0.39 : 0), ca = Math.cos(a), sa = Math.sin(a);
      const pc = soma(soma(soma(W0, mul(u, ca * Rw)), mul(v, vv)), [0, 0, sa * Rw]);
      const ur = soma(mul(u, ca), [0, 0, sa]), ut = soma(mul(u, -sa), [0, 0, ca]);
      obox(pc, mul(ur, 0.07), mul(v, 0.25), mul(ut, 0.08), '#ffc83d', { topo: '#e0a920' });
      if (trabalha && ca > 0.2 && sa > -0.2) obox(soma(pc, mul(ur, 0.06)), mul(ur, 0.02), mul(v, 0.22), mul(ut, 0.05), '#b0643c');
    }
    const de = at(0.95, 0, 0.72), ate = at(-0.35, 0, 1.0);
    viga(de, ate, 0.12, '#4a4466', { topo: '#6b6f86' });
    if (trabalha) for (let i = 0; i < 4; i++) { const p = lerp3(de, ate, (t * 0.9 + i / 4) % 1); caixa3(p[0] - 0.04, p[1] - 0.04, p[2] + 0.06, p[0] + 0.04, p[1] + 0.04, p[2] + 0.12, '#b0643c'); }
    // lança de descarga: virada para o muro enquanto trabalha; estacionada, deitada para trás
    const bx = clamp(g.x, -3.2, 3.2), alvoB = [bx, BERMA_Y, zMalha(bx, BERMA_Y) + 0.5];
    const dd = trabalha ? norma([alvoB[0] - ate[0], alvoB[1] - ate[1], 0]) : mul(u, -1);
    const ponta = soma(ate, [dd[0] * 0.75, dd[1] * 0.75, trabalha ? 0.35 : 0.1]);
    viga(ate, ponta, 0.08, '#ffc83d', { topo: '#ffd86a' });
    if (trabalha) {
      FX.push({ tipo: 'jato', de: ponta, para: alvoB, cor: '#b0643c', larg: 3 });
      FX.push({ tipo: 'poeira', p: [alvoB[0], alvoB[1] - 0.2, alvoB[2] - 0.2], t, semente: 4 });
      FX.push({ tipo: 'poeira', p: at(1.3, 0, 0.1), t, semente: 7 });
      FX.push({ tipo: 'fumaca', p: at(-0.7, 0.25, 0.75), t, semente: 2 });
      giroflex(at(-0.42, -0.2, 0.9), t);
    }
    return at(1.0, 0, 0.5);
  }

  // ---------------------------------------------------------------- 2. robô de torque, estacas, vigas, piso
  const L_EST = 1.25;
  function estaca(c, eixo, giro, zChao = -99) {   // c = ponta de baixo; eixo unitário; listras giram; corta o que está enterrado
    const topo = soma(c, mul(eixo, L_EST));
    if (eixo[2] > 0.99 && c[2] < zChao) {
      if (topo[2] <= zChao + 0.01) return topo;
      cilindro([c[0], c[1], zChao], topo, 0.055, 8, '#9aa0b5', { tampa: '#c9ced9', lados: (i) => ((i + Math.floor(giro)) % 4 ? '#9aa0b5' : '#eef0f8') });
      return topo;
    }
    cilindro(c, topo, 0.055, 8, '#9aa0b5', { tampa: '#c9ced9', lados: (i) => ((i + Math.floor(giro)) % 4 ? '#9aa0b5' : '#eef0f8') });
    cilindro(soma(c, mul(eixo, 0.05)), soma(c, mul(eixo, 0.1)), 0.17, 10, '#6b6f86', { tampa: '#9aa0b5' });   // a rosca
    return topo;
  }
  function robo(R, t) {
    const z = zMalha(R.x, R.y), L = local([R.x, R.y, z], R.dir), { u, v, at } = L;
    for (const lado of [-0.32, 0.32]) esteira(L, 0, lado, 0.85, 0.22, R.d);
    obox(at(0, 0, 0.36), mul(u, 0.4), mul(v, 0.28), [0, 0, 0.12], '#e04f5f', { topo: '#ff7a86' });
    let k = 0;
    for (let i = 0; i < 6; i++) if (R.est[i].f === 'costas') {   // estacas deitadas nas costas
      const lado = (k % 3 - 1) * 0.13, alt = 0.54 + Math.floor(k / 3) * 0.1;
      cilindro(at(-0.62, lado, alt), at(0.62, lado, alt), 0.055, 6, '#9aa0b5', { tampa: '#c9ced9' });
      k++;
    }
    const ang = R.dir + R.psi, du = [Math.cos(ang), Math.sin(ang), 0], giraC = at(0, 0, 0.5);
    prisma(giraC[0], giraC[1], giraC[2], giraC[2] + 0.16, 0.2, 0.18, 8, '#eef0f8', { topo: '#c9ced9' });
    const pM = [R.x + du[0] * 1.3, R.y + du[1] * 1.3], zg = zMalha(pM[0], pM[1]), mastroTopo = [pM[0], pM[1], z + 1.85];
    viga(soma(giraC, [0, 0, 0.12]), mastroTopo, 0.08, '#ffc83d', { topo: '#ffd86a' });
    viga(soma(giraC, [du[0] * 0.2, du[1] * 0.2, 0.05]), [pM[0] - du[0] * 0.1, pM[1] - du[1] * 0.1, z + 1.2], 0.05, '#4a4466');
    const erguido = R.sg && R.sg.tipo === 'rosca' ? 0 : 0.18;
    viga([pM[0], pM[1], zg + 0.03 + erguido], mastroTopo, 0.07, '#ffc83d', { topo: '#ffd86a' });
    obox(at(-0.18, 0, 0.62), mul(u, 0.14), mul(v, 0.16), [0, 0, 0.1], '#eef0f8', { topo: '#c9ced9' });
    giroflex(at(-0.18, 0, 0.74), t, '#ffc83d');
    return { pM, zg, mastroTopo, at };
  }
  function vigaPerfil(c, th, meia, z) {   // perfil I
    const d = [Math.cos(th), Math.sin(th), 0], n = [-d[1], d[0], 0];
    obox([c[0], c[1], z + 0.02], mul(d, meia), mul(n, 0.07), [0, 0, 0.02], '#6b6f86', { topo: '#9aa0b5' });
    obox([c[0], c[1], z + 0.07], mul(d, meia), mul(n, 0.015), [0, 0, 0.03], '#4a4466');
    obox([c[0], c[1], z + 0.11], mul(d, meia), mul(n, 0.07), [0, 0, 0.01], '#6b6f86', { topo: '#c9ced9' });
  }
  function pisoAte(xf) {   // tapete de aço desenrolado até xf (chapa com nervuras)
    if (xf <= DX0 + 0.01) return;
    const n = Math.ceil((xf - DX0) / 0.5);
    for (let i = 0; i < n; i++) {
      const x0 = DX0 + i * 0.5, x1 = Math.min(xf, x0 + 0.5);
      caixa3(x0, -DY, ZB, x1, DY, ZD, i % 2 ? '#a3a8bd' : '#9aa0b5', { topo: i % 2 ? '#b9bfcc' : '#c4c8d4' });
      linha3([x0, -DY, ZD + 0.002], [x0, DY, ZD + 0.002], '#7d8298', 1, false);
    }
  }
  function rolo(R) {
    const a = soma(R.c, mul(R.eixo, -ROLO_L / 2)), b = soma(R.c, mul(R.eixo, ROLO_L / 2));
    cilindro(a, b, R.r, 10, '#a3a8bd', { tampa: '#6b6f86', lados: (i) => ((i + Math.floor(R.giro)) % 5 ? '#a3a8bd' : '#c9ced9') });
    cilindro(soma(a, mul(R.eixo, -0.04)), soma(b, mul(R.eixo, 0.04)), 0.05, 6, '#2a2140');
  }

  // ---------------------------------------------------------------- 3. aranha de carga e arcos
  function arco(x, zb, cor) {
    const n = 10, p = (i) => { const a = (i / n) * Math.PI; return [x, Math.cos(a) * RA, zb + Math.sin(a) * RA]; };
    for (let i = 0; i < n; i++) viga(p(i), p(i + 1), 0.09, cor, { topo: '#eef0f8' });
    for (const s of [-1, 1]) caixa3(x - 0.1, s * RA - 0.1, zb - 0.03, x + 0.1, s * RA + 0.1, zb + 0.02, '#4a4466', { topo: '#6b6f86' });
  }
  const PARES = [{ x0: [ARANHA_X - 0.6, ARANHA_X + 0.6], fin: [0.6, 1.8] }, { x0: [-5.8, -4.6], fin: [-1.8, -0.6] }];
  function aranha(A, t) {
    const bz = lerp(ZAR, ZAR_AGACHA, A.agacha), abre = lerp(2.05, 1.6, A.agacha), bx = A.x, C = 1.0;
    esferaO([bx, 0, bz], [0.78, 0, 0], [0, 0.52, 0], [0, 0, 0.22], '#ff8a3d', 10, 5, { cor: (i, j) => (j >= 3 ? '#ffb07a' : '#ff8a3d') });
    caixa3(bx - 0.3, -0.12, bz + 0.18, bx + 0.3, 0.12, bz + 0.26, '#2a2140', { topo: '#3a2f63' });
    esfera([bx + 0.72, 0, bz + 0.02], 0.12, '#3fd0c9', 6, 4, { emis: true });
    FX.push({ tipo: 'brilho', p: [bx + 0.8, 0, bz + 0.02], cor: '#3fd0c9', r: 1.6 });
    for (let n = 0; n < 6; n++) {
      const lado = n < 3 ? -1 : 1, j = n % 3, hx = (j - 1) * 0.55, grupo = (j + (lado > 0 ? 1 : 0)) % 2;
      const p = (((A.d / C) + grupo * 0.5) % 1 + 1) % 1;
      let rel, sobe = 0;
      if (p < 0.5) rel = C / 4 - (p / 0.5) * (C / 2);
      else { const q = (p - 0.5) / 0.5; rel = -C / 4 + q * (C / 2); sobe = Math.sin(q * Math.PI) * 0.28; }
      const fx = bx + hx * 1.35 + rel * A.dir, fy = lado * abre, fz = zMalha(fx, fy) + sobe;
      const quadril = [bx + hx, lado * 0.42, bz - 0.04];
      const [joelho, pe] = ik2(quadril, [fx, fy, fz], 1.9, 2.1, [0, lado, 1]);
      viga(quadril, joelho, 0.09, '#4a4466', { topo: '#6b6f86' });
      viga(joelho, pe, 0.06, '#9aa0b5', { topo: '#c9ced9' });
      esfera(joelho, 0.07, '#2a2140');
      caixa3(pe[0] - 0.07, pe[1] - 0.07, pe[2], pe[0] + 0.07, pe[1] + 0.07, pe[2] + 0.04, '#2a2140');
    }
    return [bx, 0, bz];
  }
  function arcosEm(A) {   // os 4 arcos: no cavalete, sendo erguidos, carregados, baixando (um de cada vez), no lugar
    const out = [], zCarga = ZD + 0.9;
    PARES.forEach((P, n) => {
      for (let m = 0; m < 2; m++) {
        const zg = zMalha(P.x0[m], 0) + 0.02;
        let x, z, carga = false;
        if (A.pares[n] >= 1) { x = P.fin[m]; z = ZD; }
        else if (A.par === n && A.fase === 'baixa') {   // o da frente baixa primeiro, depois o de trás
          const q = m === 1 ? suave3(A.baixa / 0.55) : suave3((A.baixa - 0.45) / 0.55);
          x = P.fin[m]; z = lerp(zCarga, ZD, q); carga = q < 1;
        } else if (A.carrega === n) { x = A.x + (m ? 0.6 : -0.6); z = zCarga; carga = true; }
        else if (A.parZ[n] != null) { x = P.x0[m]; z = lerp(zg, zCarga, A.parZ[n]); carga = true; }
        else { x = P.x0[m]; z = zg; }
        out.push({ x, z, carga });
      }
    });
    return out;
  }
  function cavalete() {   // cavalete onde os arcos esperam em pé
    for (const x of [-5.85, -4.65]) for (const s of [-1, 1]) {
      const zg = zMalha(x, s * 1.6);
      viga([x - 0.25, s * 1.6, zg], [x + 0.25, s * 1.6, zg + 0.4], 0.06, '#6b6f86');
      viga([x + 0.25, s * 1.6, zg], [x - 0.25, s * 1.6, zg + 0.4], 0.06, '#6b6f86');
    }
  }

  // ---------------------------------------------------------------- 4. casco blindado (texturas refinadas)
  const bayX = (b) => [-1.8 + b * 1.2, -0.6 + b * 1.2];
  const PQ = (x, a, R) => [x, Math.cos(a) * R, ZD + Math.sin(a) * R];
  function placaCasco(b, j, desloc, idade) {   // desloc: vetor (placa chegando); idade: s desde que encaixou
    const [x0, x1] = bayX(b), a0 = (j / NJ) * Math.PI, a1 = ((j + 1) / NJ) * Math.PI, am = (a0 + a1) / 2;
    const n = [0, Math.cos(am), Math.sin(am)], D = desloc || [0, 0, 0], M = (p) => soma(p, D);
    const base = (b + j) % 2 ? '#b9bfcc' : '#adb3c2', R2 = RC + 0.006;
    face([M(PQ(x0 + 0.012, a0 + 0.004, RC)), M(PQ(x1 - 0.012, a0 + 0.004, RC)), M(PQ(x1 - 0.012, a1 - 0.004, RC)), M(PQ(x0 + 0.012, a1 - 0.004, RC))], base, { n, duplo: true, cor2: '#4a4466' });
    // painel em relevo
    const ix0 = x0 + 0.12, ix1 = x1 - 0.12, ia0 = a0 + 0.07, ia1 = a1 - 0.07;
    face([M(PQ(ix0, ia0, R2)), M(PQ(ix1, ia0, R2)), M(PQ(ix1, ia1, R2)), M(PQ(ix0, ia1, R2))], mixHex(base, '#ffffff', 0.18), { n });
    linha3(M(PQ(ix0, ia0, R2 + 0.002)), M(PQ(ix1, ia0, R2 + 0.002)), '#7d8298', 1, false);
    linha3(M(PQ(ix0, ia1, R2 + 0.002)), M(PQ(ix1, ia1, R2 + 0.002)), '#ffffff', 1, false);
    for (const xx of [x0 + 0.06, x1 - 0.06]) for (const aa of [a0 + 0.035, a1 - 0.035]) {   // rebites
      const p = M(PQ(xx, aa, RC + 0.012));
      caixa3(p[0] - 0.018, p[1] - 0.018, p[2] - 0.018, p[0] + 0.018, p[1] + 0.018, p[2] + 0.018, '#4a4466', { topo: '#9aa0b5' });
    }
    if (j === 0 || j === NJ - 1) {   // faixa laranja na fileira de baixo
      const fa0 = j === 0 ? a0 + 0.06 : a1 - 0.2, fa1 = fa0 + 0.14;
      face([M(PQ(x0 + 0.02, fa0, R2 + 0.002)), M(PQ(x1 - 0.02, fa0, R2 + 0.002)), M(PQ(x1 - 0.02, fa1, R2 + 0.002)), M(PQ(x0 + 0.02, fa1, R2 + 0.002))], '#e2603b', { n });
    }
    if ((j === 1 || j === 4) && b !== 1) {   // grade de ventilação
      const gx = (x0 + x1) / 2;
      face([M(PQ(gx - 0.2, am - 0.09, R2 + 0.003)), M(PQ(gx + 0.2, am - 0.09, R2 + 0.003)), M(PQ(gx + 0.2, am + 0.09, R2 + 0.003)), M(PQ(gx - 0.2, am + 0.09, R2 + 0.003))], '#3a2f63', { n });
      for (let g = -1; g <= 1; g++) linha3(M(PQ(gx - 0.18, am + g * 0.05, R2 + 0.005)), M(PQ(gx + 0.18, am + g * 0.05, R2 + 0.005)), '#9aa0b5', 1, false);
    }
    if ((j === 2 || j === 3) && b === 0) {   // painel solar fino no teto
      face([M(PQ(x0 + 0.1, a0 + 0.05, R2 + 0.004)), M(PQ(x1 - 0.1, a0 + 0.05, R2 + 0.004)), M(PQ(x1 - 0.1, a1 - 0.05, R2 + 0.004)), M(PQ(x0 + 0.1, a1 - 0.05, R2 + 0.004))], '#2c3f8a', { n });
      for (let g = 1; g < 4; g++) { const xx = lerp(x0 + 0.1, x1 - 0.1, g / 4); linha3(M(PQ(xx, a0 + 0.05, R2 + 0.006)), M(PQ(xx, a1 - 0.05, R2 + 0.006)), '#8fb4ff', 1, false); }
    }
    if (desloc == null) {   // emendas: gel azul fresco que seca e fica cinza
      const fresco = clamp(1 - idade / 2.5), cor = fresco > 0 ? mixHex('#7d8298', '#3fd0c9', fresco) : '#7d8298';
      linha3(PQ(x0, a1, RC + 0.008), PQ(x1, a1, RC + 0.008), cor, 1, fresco > 0.3);
      linha3(PQ(x1, a0, RC + 0.008), PQ(x1, a1, RC + 0.008), cor, 1, fresco > 0.3);
    }
    return M(PQ((x0 + x1) / 2, am, RC));
  }
  function parede(x, k, s) {   // ponta do túnel: meio-disco que sobe de baixo para cima, com friso e painéis
    if (k <= 0) return;
    const zt = ZD + RC * suave3(k), pts = [];
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; pts.push([x, Math.cos(a) * RC, Math.min(zt, ZD + Math.sin(a) * RC)]); }
    face(pts, '#c4c8d4', { n: [s, 0, 0], duplo: true, cor2: '#4a4466' });
    const xo = x + s * 0.008;
    for (const yy of [-0.7, 0.7]) linha3([xo, yy, ZD], [xo, yy, Math.min(zt, ZD + Math.sqrt(RC * RC - yy * yy))], '#7d8298', 1, false);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI, b2 = ((i + 1) / 16) * Math.PI, p = [x + s * 0.02, Math.cos(a) * RC, ZD + Math.sin(a) * RC], q = [x + s * 0.02, Math.cos(b2) * RC, ZD + Math.sin(b2) * RC];
      if (p[2] > zt || q[2] > zt) continue;
      viga(p, q, 0.06, '#6b6f86', { topo: '#9aa0b5' });
    }
  }
  function porta(aberta) {
    const x = XC0 - 0.02;
    caixa3(x - 0.05, -0.4, ZD, x, 0.4, ZD + 0.98, '#eef0f8', { topo: '#c9ced9' });
    for (let i = 0; i < 6; i++) {   // faixa zebrada
      const z0 = ZD + i * 0.16;
      caixa3(x - 0.06, -0.4, z0, x - 0.05, -0.33, z0 + 0.08, '#ffc83d');
      caixa3(x - 0.06, 0.33, z0 + 0.08, x - 0.05, 0.4, z0 + 0.16, '#ffc83d');
    }
    caixa3(x - 0.06, -0.3, ZD + 0.02, x - 0.04, 0.3, ZD + 0.88, aberta ? '#ffe58a' : '#3f8efc', { emis: aberta });
    caixa3(x - 0.07, 0.18, ZD + 0.42, x - 0.05, 0.26, ZD + 0.52, aberta ? '#4ed37a' : '#ffc83d', { emis: true });
    caixa3(x - 0.5, -0.42, ZD - 0.3, x, 0.42, ZD, '#6b6f86', { topo: '#9aa0b5' });
    caixa3(x - 0.9, -0.42, ZD - 0.32, x - 0.5, 0.42, ZD - 0.15, '#6b6f86', { topo: '#9aa0b5' });
  }
  function escada(k) {   // escada na parede −x até o teto (sobe junto com a parede)
    if (k <= 0) return;
    const x = XC0 - 0.08, zt = ZD + Math.sqrt(RC * RC - ESC_Y * ESC_Y), zk = lerp(ZD, zt, suave3(k));
    for (const dy of [-0.12, 0.12]) viga([x, ESC_Y + dy, ZD - 0.25], [x, ESC_Y + dy, zk + 0.2 * k], 0.03, '#ffc83d');
    for (let z = ZD; z < zk; z += 0.14) viga([x, ESC_Y - 0.12, z], [x, ESC_Y + 0.12, z], 0.02, '#ffc83d');
  }
  function acabamentoTeto(t, ligado) {   // corrimão no cume, mastro de antena com luz piscando
    const yr = -0.22, zr = roofZ(yr);
    for (let x = -1.65; x <= 0.06; x += 0.425) viga([x, yr, zr], [x, yr, zr + 0.22], 0.025, '#9aa0b5');
    viga([-1.65, yr, zr + 0.22], [0.05, yr, zr + 0.22], 0.025, '#ffc83d');
    const ax = -1.4, ay = -0.55, za = roofZ(ay);
    viga([ax, ay, za], [ax, ay, za + 0.95], 0.04, '#9aa0b5');
    viga([ax - 0.12, ay, za + 0.75], [ax + 0.12, ay, za + 0.75], 0.02, '#9aa0b5');
    viga([ax - 0.08, ay, za + 0.85], [ax + 0.08, ay, za + 0.85], 0.02, '#9aa0b5');
    const pisca = Math.floor(t * 1.5) % 2 === 0;
    caixa3(ax - 0.04, ay - 0.04, za + 0.95, ax + 0.04, ay + 0.04, za + 1.02, pisca ? '#ff4d4d' : '#6b2a2a', { emis: pisca });
    if (pisca) FX.push({ tipo: 'brilho', p: [ax, ay, za + 1.0], cor: '#ff4d4d', r: 1.8 });
    if (ligado) giroflex([XC0 + 0.25, 0, roofZ(0) + 0.02], t, '#4ed37a');
  }
  function saia() {   // rodapé escuro do casco, rente ao piso
    for (const s of [-1, 1]) caixa3(-1.8, s * RC - 0.04, ZD, 1.8, s * RC + 0.04, ZD + 0.08, '#4a4466', { topo: '#6b6f86' });
  }
  function plataforma(p, t) {
    const zg = zMalha(p.x, p.y), baixo = zg + 0.19;
    const top = p.zTopo == null ? baixo : Math.max(baixo, lerp(p.zTopo, baixo, p.baixa)), h = top - zg - 0.05;
    caixa3(p.x - 0.3, p.y - 0.22, zg + 0.03, p.x + 0.3, p.y + 0.22, zg + 0.14, '#ffc83d', { topo: '#e0a920' });
    for (const wx of [-0.22, 0.22]) for (const wy of [-0.2, 0.2]) cilindro([p.x + wx, p.y + wy - 0.03, zg + 0.05], [p.x + wx, p.y + wy + 0.03, zg + 0.05], 0.05, 6, '#2a2140');
    if (h > 0.16) for (const s of [-1, 1]) {
      const y = p.y + s * 0.18;
      for (let i = 0; i < 3; i++) {
        const z0 = zg + 0.14 + (i / 3) * (h - 0.14), z1 = zg + 0.14 + ((i + 1) / 3) * (h - 0.14);
        viga([p.x - 0.25, y, z0], [p.x + 0.25, y, z1], 0.035, '#2a2140');
        viga([p.x + 0.25, y, z0], [p.x - 0.25, y, z1], 0.035, '#2a2140');
      }
    }
    caixa3(p.x - 0.32, p.y - 0.24, top - 0.05, p.x + 0.32, p.y + 0.24, top, '#ffc83d', { topo: '#ffd86a' });
    for (const s of [-1, 1]) viga([p.x - 0.32, p.y + s * 0.24, top + 0.28], [p.x + 0.32, p.y + s * 0.24, top + 0.28], 0.025, '#ffc83d');
    if (h > 0.2) giroflex([p.x + 0.25, p.y, zg + 0.14], t);
    return top;
  }
  function pilhaPlacas(n) {
    const [x, y] = PILHA_PL, zg = zMalha(x, y);
    caixa3(x - 0.35, y - 0.3, zg, x + 0.35, y + 0.3, zg + 0.08, '#8f6a45', { topo: '#a07a50' });
    for (let i = 0; i < n; i++) caixa3(x - 0.32, y - 0.27, zg + 0.08 + i * 0.03, x + 0.32, y + 0.27, zg + 0.105 + i * 0.03, i % 2 ? '#b9bfcc' : '#adb3c2', { topo: '#d8dce8' });
  }

  // ---------------------------------------------------------------- 5. janelas · 6. cabo
  function janelas(vidro, acesas) {
    JAN.forEach(([y0, y1], i) => {
      const x = XC1 + 0.012, q = clamp(vidro[i]);
      caixa3(x, y0 - 0.07, JZ0 - 0.07, x + 0.06, y1 + 0.07, JZ1 + 0.07, '#eef0f8', { topo: '#c9ced9' });
      caixa3(x + 0.06, y0 - 0.09, JZ0 - 0.1, x + 0.1, y1 + 0.09, JZ0 - 0.06, '#9aa0b5', { topo: '#c9ced9' });   // pingadeira
      face([[x + 0.065, y0, JZ0], [x + 0.065, y1, JZ0], [x + 0.065, y1, JZ1], [x + 0.065, y0, JZ1]], acesas[i] > 0.5 ? '#ffe58a' : '#1a1430', { n: [1, 0, 0], emis: acesas[i] > 0.5 });
      if (q > 0) {
        const z1 = lerp(JZ0 + 0.02, JZ1, suave3(q));
        for (const dx of [0.072, 0.086, 0.1]) face([[x + dx, y0 + 0.02, JZ0], [x + dx, y1 - 0.02, JZ0], [x + dx, y1 - 0.02, z1], [x + dx, y0 + 0.02, z1]], '#8fe6ff', { n: [1, 0, 0], alfa: 0.26 });
        if (q < 1) FX.push({ tipo: 'brilho', p: [x + 0.12, (y0 + y1) / 2, z1], cor: '#e8f6ff', r: 2 });
        else {
          linha3([x + 0.105, y0, JZ0], [x + 0.105, y1, JZ0], '#2a2140', 1, false); linha3([x + 0.105, y0, JZ1], [x + 0.105, y1, JZ1], '#2a2140', 1, false);
          linha3([x + 0.105, y0 + 0.08, JZ0 + 0.3], [x + 0.105, y0 + 0.2, JZ1 - 0.04], '#ffffff', 1, true);
        }
      }
      if (acesas[i] > 0.5 && NOITE > 0.2) FX.push({ tipo: 'brilho', p: [x + 0.15, (y0 + y1) / 2, (JZ0 + JZ1) / 2], cor: '#ffe58a', r: 3 });
    });
  }
  function caboAte(q) {
    const segs = CABO.length - 1, tot = clamp(q) * segs;
    let ponta = null;
    for (let i = 0; i < segs; i++) {
      const f = clamp(tot - i);
      if (f <= 0) break;
      const a = CABO[i], b = [lerp(CABO[i][0], CABO[i + 1][0], f), lerp(CABO[i][1], CABO[i + 1][1], f)];
      const n = Math.max(1, Math.ceil(dist2(a, b) / 0.3)), ult = i === segs - 1;
      for (let j = 0; j < n; j++) {
        const xa = lerp(a[0], b[0], j / n), ya = lerp(a[1], b[1], j / n), xb = lerp(a[0], b[0], (j + 1) / n), yb = lerp(a[1], b[1], (j + 1) / n);
        const za = ult ? lerp(zMalha(a[0], a[1]) + 0.03, ZD + 0.12, (j / n) * f) : zMalha(xa, ya) + 0.03;
        const zb = ult ? lerp(zMalha(a[0], a[1]) + 0.03, ZD + 0.12, ((j + 1) / n) * f) : zMalha(xb, yb) + 0.03;
        viga([xa, ya, za], [xb, yb, zb], 0.05, '#2a2140');
      }
      ponta = [b[0], b[1]];
    }
    return ponta;
  }
  function bobina(cheia) {
    const [bx, by] = CABO[0], zb = zMalha(bx, by);
    for (const sy of [-0.2, 0.2]) cilindro([bx, by + sy - 0.03, zb + 0.3], [bx, by + sy + 0.03, zb + 0.3], 0.3, 10, '#8f6a45', { tampa: '#a07a50' });
    cilindro([bx, by - 0.17, zb + 0.3], [bx, by + 0.17, zb + 0.3], lerp(0.12, 0.26, cheia), 8, '#2a2140');
  }
  function caixaLigacao(ligado, t) {
    const x = XC1 + 0.02, y = -1.05;
    caixa3(x, y - 0.16, ZD + 0.02, x + 0.1, y + 0.16, ZD + 0.36, '#6b6f86', { topo: '#9aa0b5' });
    caixa3(x + 0.1, y - 0.06, ZD + 0.22, x + 0.11, y + 0.06, ZD + 0.3, ligado ? '#4ed37a' : '#ff4d4d', { emis: true });
    if (ligado && Math.floor(t * 2) % 2) FX.push({ tipo: 'brilho', p: [x + 0.13, y, ZD + 0.26], cor: '#4ed37a', r: 1.6 });
  }

  // ---------------------------------------------------------------- 7. cúpula do telescópio
  function cupula(cresce, k, abre, telK, TDd) {   // cresce: monta junto com as paredes; k: metades fecham
    if (cresce <= 0) return null;
    const [cx, cy] = DOMO, zr = ZR, sc = suave3(cresce);
    caixa3(cx - 0.52 * sc, cy - 0.5 * sc, ZD + RC - 0.08, cx + 0.52 * sc, cy + 0.5 * sc, zr, '#6b6f86', { topo: '#9aa0b5' });
    prisma(cx, cy, zr, zr + 0.08 * sc, (DR + 0.04) * sc, (DR + 0.04) * sc, 12, '#4a4466', { topo: '#2a2140' });
    const zb = zr + 0.08 * sc, n = 8, m = 4, R = DR * sc;
    for (const s of [-1, 1]) {
      const fi = (1 - suave3(k)) * 1.7 + abre * 0.24, dob = [cx, cy + s * R, zb];
      const P = (i, j) => {
        const al = (i / n) * Math.PI, be = (j / m) * (Math.PI / 2);
        const p = [cx + Math.cos(al) * Math.cos(be) * R, cy + s * Math.sin(al) * Math.cos(be) * R, zb + Math.sin(be) * R];
        return soma(dob, girarEm(sub3(p, dob), [1, 0, 0], s * fi));
      };
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const al = ((i + 0.5) / n) * Math.PI, be = ((j + 0.5) / m) * (Math.PI / 2);
        const nr = girarEm([Math.cos(al) * Math.cos(be), s * Math.sin(al) * Math.cos(be), Math.sin(be)], [1, 0, 0], s * fi);
        face(j === m - 1 ? [P(i, j), P(i + 1, j), P(i, j + 1)] : [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)],
             (i + j) % 2 ? '#eef0f8' : '#dfe3ee', { n: nr, duplo: true, cor2: '#4a4466' });
      }
    }
    if (telK <= 0) return [cx, cy, zb + 0.3];
    const piv = [cx, cy, zb + 0.08], alvo = norma(lerp3([0, 0, 1], TDd || [0.3, -0.4, 0.85], suave3(clamp((telK - 0.35) / 0.65))));
    const sob = suave3(clamp(telK / 0.35));
    cilindro(soma(piv, mul(alvo, -0.18)), soma(piv, mul(alvo, 0.2 + 0.5 * sob)), 0.085, 8, '#eef0f8', { tampa: '#2a2140', lados: (i) => (i % 4 ? '#eef0f8' : '#3f8efc') });
    cilindro(soma(piv, mul(alvo, 0.65 * sob)), soma(piv, mul(alvo, 0.7 * sob + 0.02)), 0.1, 8, '#3f8efc', { tampa: '#8fe6ff' });
    return soma(piv, mul(alvo, 0.7 * sob));
  }

  // ---------------------------------------------------------------- cena
  const ZM = ZD + 0.7, YAW_TERRA = 4.45;
  let TD = null;
  function terraDir() {
    const yaw = YAW_TERRA, dir = [Math.cos(yaw), -Math.sin(yaw), 0], longe = [-Math.sin(yaw), -Math.cos(yaw), 0];
    return norma(soma(soma(mul(dir, 0.3), [0, 0, 0.9]), mul(longe, 0.3)));
  }
  function montar(t, tc, s) {
    FACES = []; TAGS = []; FX = []; FOCO = { pessoas: [], trator: null };
    S = s;
    if (!TD) { TD = terraDir(); TERRA_DIR = TD; }
    const P = plano();
    chaoG();
    berma(s.berma);
    escavadeira(s.escG, t, s.escTrab);
    // fundação: robô e estacas
    const R = s.robo, rb = robo(R, t);
    let girando = false;
    R.est.forEach((e, i) => {
      const [px, py] = P.robo.ordem[i];
      if (e.f === 'costas') return;
      if (e.f === 'pega') {   // sobe das costas do robô até o mastro, ficando de pé
        const q = suave3(e.q), eixoA = [Math.cos(R.dir), Math.sin(R.dir), 0];
        const base0 = soma(rb.at(0, 0, 0.6), mul(eixoA, -L_EST / 2)), base1 = [rb.pM[0], rb.pM[1], rb.zg + 0.02];
        const c = lerp3(base0, base1, q);
        c[2] += Math.sin(q * Math.PI) * 0.5;
        estaca(c, norma(lerp3(eixoA, [0, 0, 1], q)), 0);
        return;
      }
      const zg = zMalha(px, py), en = e.f === 'rosca' ? e.q : e.f === 'mastro' ? 0 : 1;
      const topoZ = lerp(zg + L_EST + 0.02, ZB - 0.06, suave3(en));
      estaca([px, py, topoZ - L_EST], [0, 0, 1], e.f === 'rosca' ? tc * 14 : 0, zg);
      if (en >= 1) caixa3(px - 0.13, py - 0.13, ZB - 0.08, px + 0.13, py + 0.13, ZB - 0.04, '#4a4466', { topo: '#6b6f86' });
      if (e.f === 'rosca') {
        girando = true;
        const cab = [px, py, topoZ + 0.1], a = t * 9;
        obox(cab, [0.12, 0, 0], [0, 0.12, 0], [0, 0, 0.1], '#2a2140', { topo: '#3a2f63' });
        for (const ss of [0, Math.PI]) viga(cab, soma(cab, [Math.cos(a + ss) * 0.18, Math.sin(a + ss) * 0.18, 0.02]), 0.03, '#ffc83d');
        FX.push({ tipo: 'poeira', p: [px, py, zg + 0.05], t, semente: 9 });
      }
    });
    if (!girando) obox([rb.pM[0], rb.pM[1], rb.mastroTopo[2] - 0.15], [0.12, 0, 0], [0, 0.12, 0], [0, 0, 0.1], '#2a2140', { topo: '#3a2f63' });
    // vigas (deitadas ao lado → erguidas pelos colonos)
    P.vigas.forEach((v, i) => {
      const q = suave3(s.vigas[i]), c = [lerp(v.dei[0], v.fin[0], q), lerp(v.dei[1], v.fin[1], q)];
      const z = lerp(zMalha(v.dei[0], v.dei[1]), ZB - 0.12, q) + Math.sin(q * Math.PI) * 0.4;
      vigaPerfil(c, lerp(v.th0, v.th1, q), v.meia, z);
    });
    // piso e rolo
    pisoAte(s.piso);
    rolo(s.rolo);
    // arcos e aranha
    cavalete();
    const arcos = arcosEm(s.aranha);
    for (const a of arcos) arco(a.x, a.z, a.carga ? '#ffc83d' : '#9aa0b5');
    const corpo = aranha(s.aranha, t);
    for (const a of arcos) if (a.carga) linha3([corpo[0], 0, corpo[2] - 0.2], [a.x, 0, a.z + RA], '#2a2140', 1, false);
    if (s.aranha.fase === 'aperta' && Math.floor(t * 8) % 3 === 0) for (const x of PARES[s.aranha.par].fin) for (const sy of [-1, 1]) FX.push({ tipo: 'faisca', p: [x, sy * RA, ZD + 0.05], t, semente: 5 });
    // casco
    const placasVis = s.placas + (s.chegando >= s.placas && s.chegQ > 0 ? 1 : 0);
    if (placasVis > 0) saia();
    s.zPlat = plataforma(s.plat, t);
    for (let n = 0; n < placasVis; n++) {
      const vg = P.vaga(n), nova = n === s.chegando && s.chegQ < 1;
      let desloc = null;
      if (nova) {   // sai das mãos de quem está na plataforma e encaixa
        const [x0, x1] = bayX(vg.b), am = ((vg.j + 0.5) / NJ) * Math.PI, fin = PQ((x0 + x1) / 2, am, RC);
        const maos = [s.plat.x, s.plat.y, s.zPlat + 1.05], e = suave3(s.chegQ);
        desloc = mul(sub3(maos, fin), 1 - e);
        desloc[1] += vg.lado * Math.sin(e * Math.PI) * 0.25;
      }
      placaCasco(vg.b, vg.j, desloc, nova ? 0 : s.tc - s.placaT[n]);
    }
    pilhaPlacas(PLACAS - placasVis);
    parede(XC0, s.paredes, -1); parede(XC1, s.paredes, 1);
    escada(s.paredes);
    if (s.paredes >= 1) { porta(s.portaAberta); janelas(s.vidro, s.acesas); caixaLigacao(s.ligado, t); acabamentoTeto(t, s.ligado); }
    // energia
    bobina(1 - s.cabo);
    if (s.cabo > 0) { const ponta = caboAte(s.cabo); if (s.cabo < 1 && ponta) s.caboP = ponta; }
    // telescópio
    cupula(s.paredes, s.cupula, s.abre, s.tel, TD);
    if (s.noite > 0.3) FX.push({ tipo: 'brilho', p: [XC0 - 0.1, 0, ZD + 0.5], cor: '#ffe58a', r: 3.4 });
    pessoas(t, s);
    return {};
  }

  // ---------------------------------------------------------------- colonos: alvo de cada um (onde QUER estar)
  function alvo(id, k, i, tc, s) {
    const rr = { x: 0, y: 0, a: 'parar', o: null, z: null, cola: false };
    const no = (xx, yy, a, o, cola = false) => { rr.x = xx; rr.y = yy; rr.a = a; rr.o = o; rr.cola = cola; return rr; };
    const olhar = (x, y, p) => Math.atan2(p[1] - y, p[0] - x);
    const P = plano();
    if (id === 'abertura') return no(-1.6 + i * 0.8, -4.3 - (i % 2) * 0.25, ['tablet', 'parar', 'sinalizar', 'parar', 'tablet'][i], Math.PI / 2);
    if (id === 'escavar') {
      const g = s.escG, lug = [[-3.0, -4.1, 'sinalizar'], [2.4, -4.1, 'tablet'], [-2.2, 3.4, 'parar'], [2.3, 3.6, 'tablet'], [0.0, -4.45, 'parar']][i];
      return no(lug[0], lug[1], lug[2], olhar(lug[0], lug[1], [g.x, g.y]));
    }
    if (id === 'estacas') {
      const R = s.robo, vg = P.vigas, rl = P.rolo;
      if (tc >= rl.t0 - 1.6 && (i === 0 || i === 2)) {   // rolo do piso: i2 e i0 erguem pelas pontas e empurram pelos lados
        const ponta = i === 2 ? -1 : 1, Rr = s.rolo;
        if (tc < rl.t1) { const p = soma(Rr.c, mul(Rr.eixo, ponta * (ROLO_L / 2 + 0.22))); return no(p[0], p[1], tc >= rl.t0 ? 'carregar' : 'agachar', olhar(p[0], p[1], Rr.c), tc >= rl.t0); }
        if (tc < rl.t2) return no(Rr.c[0] - 0.15, ponta * 1.78, 'carregar', 0, true);
        return no(DX1 + 0.5, ponta * 1.9, 'parar', Math.PI);
      }
      const eqs = { A: [0, 1], B: [2, 3] };
      for (const nome of ['A', 'B']) {   // vigas: cada equipe pega pelas pontas
        const m = eqs[nome].indexOf(i);
        if (m < 0) continue;
        const n = vg.findIndex((w) => w.eq === nome && tc < w.t1);
        if (n < 0 || tc < vg[n].t0 - 3.0) break;
        const v = vg[n], q = suave3(clamp((tc - v.t0) / (v.t1 - v.t0))), c = [lerp(v.dei[0], v.fin[0], q), lerp(v.dei[1], v.fin[1], q)], th = lerp(v.th0, v.th1, q);
        const d = [Math.cos(th), Math.sin(th)], sg = m === 0 ? -1 : 1, p = [c[0] + d[0] * sg * (v.meia + 0.22), c[1] + d[1] * sg * (v.meia + 0.22)];
        return no(p[0], p[1], tc >= v.t0 ? 'carregar' : 'agachar', Math.atan2(-d[1] * sg, -d[0] * sg), tc >= v.t0);
      }
      if (i === 0 && tc < P.robo.fim - 2) {   // guia anda ao lado do robô
        const ca = Math.cos(R.dir), sa = Math.sin(R.dir), x = R.x - ca * 0.95 + sa * 0.7, y = R.y - sa * 0.95 - ca * 0.7;
        return no(x, y, 'sinalizar', olhar(x, y, [R.x, R.y]));
      }
      const lug = [[0.6, -2.3, 'parar'], [-3.3, -1.3, 'tablet'], [-2.3, -2.95, 'parar'], [2.3, -2.95, 'tablet'], [-2.4, 2.6, 'parar']][i];
      return no(lug[0], lug[1], lug[2], olhar(lug[0], lug[1], [R.x, R.y]));
    }
    if (id === 'arcos') {
      const A = s.aranha, par = A.pares[0] >= 2 || A.par === 1 || A.carrega === 1 ? 1 : 0;
      if (i < 4) {
        const x = PARES[par].fin[i < 2 ? 0 : 1], y = (i % 2 ? 1 : -1) * 1.78, nosso = A.par === par;
        return no(x, y, nosso && A.fase === 'aperta' ? 'chave' : nosso && A.fase === 'baixa' ? 'sinalizar' : 'parar', y < 0 ? Math.PI / 2 : -Math.PI / 2);
      }
      return no(-3.5, -2.1, 'sinalizar', olhar(-3.5, -2.1, [A.x, 0]));
    }
    if (id === 'casco') {
      const p = s.plat, lado = p.y >= 0 ? 1 : -1, C = P.casco;
      if (i === 0) {   // sobe na plataforma e trabalha lá em cima; desce quando ela abaixa
        if (tc >= C.embarque && tc < C.desceFim) {
          rr.z = s.zPlat;
          return no(p.x, p.y, s.chegando >= 0 && s.chegQ > 0 && s.chegQ < 1 ? 'soldar' : 'parar', -lado * Math.PI / 2, true);
        }
        return no(tc < C.embarque ? -2.2 : -2.4, tc < C.embarque ? 2.6 : -2.8, 'tablet', olhar(-2.4, -2.8, [0, 0]));
      }
      if (i === 1) { const x = p.x + 0.6, y = p.y + lado * 0.42; return no(x, y, 'tablet', olhar(x, y, [p.x, 0])); }
      if (i === 2 || i === 3) {   // vai e volta da pilha de placas até a plataforma
        if (s.placas >= PLACAS) return no(PILHA_PL[0] - 0.6 - (i - 2) * 0.5, PILHA_PL[1] - 0.8, 'parar', Math.PI);
        const fase = Math.floor(tc * 0.2 + (i - 2) * 0.5) % 2;
        if (fase === 0) return no(PILHA_PL[0] - 0.45 + (i - 2) * 0.3, PILHA_PL[1] - 0.45, 'agachar', olhar(PILHA_PL[0], PILHA_PL[1] - 0.45, PILHA_PL));
        return no(p.x - 0.55 + (i - 2) * 0.25, p.y + lado * 0.55, 'carregar', -lado * Math.PI / 2);
      }
      return no(-2.9, 2.4, 'agachar', -Math.PI / 4);
    }
    if (id === 'janelas') {
      const lug = [[XC1 + 0.3, -1.3, 'chave'], [XC1 + 0.3, 1.3, 'tablet'], [3.4, -2.7, 'tablet'], [2.9, -2.4, 'parar'], [3.0, 2.0, 'parar']][i];
      return no(lug[0], lug[1], lug[2], olhar(lug[0], lug[1], [XC1, 0]));
    }
    if (id === 'painel') {
      if (k < 0.36 && i < 2) {
        const pt = s.caboP || CABO[CABO.length - 1], seg = Math.min(CABO.length - 2, Math.floor(clamp(s.cabo) * (CABO.length - 1)));
        const d = norma([CABO[seg + 1][0] - CABO[seg][0], CABO[seg + 1][1] - CABO[seg][1], 0]), lado = i ? 0.25 : -0.25;
        return no(pt[0] - d[0] * (0.15 + i * 0.55) - d[1] * lado, pt[1] - d[1] * (0.15 + i * 0.55) + d[0] * lado, 'carregar', Math.atan2(d[1], d[0]));
      }
      if (k >= 0.9) return no(2.6 + (i % 2) * 0.5, -1.4 + i * 0.6, 'festa', Math.PI);
      if (i === 0) return no(XC1 + 0.4, -1.05, 'agachar', Math.PI);
      const lug = [null, [2.7, -0.2, 'tablet'], [2.9, 0.7, 'parar'], [3.2, -1.9, 'parar'], [2.6, 1.6, 'tablet']][i];
      return no(lug[0], lug[1], lug[2], olhar(lug[0], lug[1], [XC1, 0]));
    }
    if (id === 'telescopio') {
      const lug = [[0.9, -2.6], [1.6, -2.4], [-0.2, -2.7], [2.3, -2.1], [0.4, -3.2]][i], st = tc - E('telescopio').ini;
      return no(lug[0], lug[1], st >= P.tel.festa ? 'festa' : i % 2 ? 'tablet' : 'parar', olhar(lug[0], lug[1], DOMO));
    }
    if (id === 'terra') return no(XC0 - 1.1 - i * 0.5, -0.15 + (i % 2) * 0.12, i === 0 ? 'lanterna' : 'parar', 0);
    return no(XC0 - 1.2 - (i % 3) * 0.5, -1.0 + Math.floor(i / 3) * 1.3 + (i % 3) * 0.15, 'festa', 0);
  }

  // ---------------------------------------------------------------- colonos: andam até o alvo (sem teletransporte)
  // A trajetória de cada colono é calculada UMA vez para o vídeo inteiro (passo fixo de 0,05 s) e cada quadro só
  // interpola entre dois passos: nenhum quadro discorda do vizinho, então ninguém treme. Velocidade e aceleração
  // limitadas, freada sem passar do ponto, olhar virando com velocidade máxima, passada pela distância andada.
  // Quem "pega" algo (viga, rolo, plataforma) acompanha o alvo pela velocidade dele, sem encaixe com pulo.
  const DT = 0.05, VMAX = 1.5, ACC = 4.0, GANHO = 2.4, GIRO = 4.5;
  const CX = { x0: -2.12, x1: 2.12, y0: -1.82, y1: 1.82 };
  const QUINAS = [[-2.4, -2.1], [2.4, -2.1], [2.4, 2.1], [-2.4, 2.1]];
  function cruzaCaixa(a, b) {
    let t0 = 0, t1 = 1;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - CX.x0], [dx, CX.x1 - a[0]], [-dy, a[1] - CX.y0], [dy, CX.y1 - a[1]]]) {
      if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return t1 - t0 > 1e-4;
  }
  function desvio(p, alvoP) {
    if (!cruzaCaixa(p, alvoP)) return alvoP;
    let melhor = null, custo = 1e9;
    for (const c of QUINAS) {
      if (cruzaCaixa(p, c)) continue;
      const v = dist2(p, c) + dist2(c, alvoP) + (cruzaCaixa(c, alvoP) ? 3 : 0);
      if (v < custo) { custo = v; melhor = c; }
    }
    return melhor || alvoP;
  }
  let TRAJ = null;
  function trajetorias() {
    if (TRAJ && TRAJ.ob === OB) return TRAJ;
    const N = Math.ceil(OB.duracao / DT) + 2, nc = OB.colonos.length, ar = E('arcos');
    const st = OB.colonos.map(() => ({ p: null, v: [0, 0], h: 0, d: 0, tgAnt: null, liga: 0 }));
    const out = OB.colonos.map(() => []);
    for (let n = 0; n < N; n++) {
      const tau = n * DT, { e, k } = etapaEm(Math.min(tau, OB.duracao)), sE = estado(tau);
      for (let i = 0; i < nc; i++) {
        const c = st[i], tg = { ...alvo(e.id, k, i, tau, sE) };
        if (!c.p) { c.p = [tg.x, tg.y]; c.h = tg.o != null ? tg.o : 0; c.tgAnt = [tg.x, tg.y]; }
        const err = [tg.x - c.p[0], tg.y - c.p[1]], d = Math.hypot(err[0], err[1]);
        const tv = [(tg.x - c.tgAnt[0]) / DT, (tg.y - c.tgAnt[1]) / DT], tvl = Math.hypot(tv[0], tv[1]);
        c.tgAnt = [tg.x, tg.y];
        let want, acc = ACC;
        if (tg.cola && d < 0.6 && tvl < 3) {   // segurando algo: acompanha a velocidade do objeto
          want = [tv[0] + err[0] * 6, tv[1] + err[1] * 6]; acc = 14;
          c.liga = Math.min(1, c.liga + DT / 0.3);
        } else {
          c.liga = Math.max(0, c.liga - DT / 0.3);
          const w = ar && tau >= ar.ini ? desvio(c.p, [tg.x, tg.y]) : [tg.x, tg.y];
          const dx = w[0] - c.p[0], dy = w[1] - c.p[1], dd = Math.hypot(dx, dy);
          const vel = d < 0.015 ? 0 : Math.min(VMAX, GANHO * d + 0.04);
          want = dd > 1e-6 ? [dx / dd * vel, dy / dd * vel] : [0, 0];
        }
        let ax = want[0] - c.v[0], ay = want[1] - c.v[1];
        const al = Math.hypot(ax, ay), lim = acc * DT;
        if (al > lim) { ax *= lim / al; ay *= lim / al; }
        c.v = [c.v[0] + ax, c.v[1] + ay];
        c.p = [c.p[0] + c.v[0] * DT, c.p[1] + c.v[1] * DT];
        const vel = Math.hypot(c.v[0], c.v[1]), anda = vel > 0.12 && !(tg.cola && c.liga > 0.5 && tvl < 0.05);
        // olhar: para onde anda (quando anda de verdade) ou para o que o alvo pede; gira no máximo GIRO rad/s
        const quer = anda && !(tg.cola && c.liga > 0.5) ? Math.atan2(c.v[1], c.v[0]) : tg.o != null ? tg.o : c.h;
        const dh = angN(quer - c.h);
        c.h += clamp(dh, -GIRO * DT, GIRO * DT);
        c.d += vel * DT;
        out[i].push({ x: c.p[0], y: c.p[1], h: c.h, d: c.d, vel, anda, a: tg.a, z: tg.z, liga: c.liga, cola: tg.cola });
      }
    }
    TRAJ = { ob: OB, out };
    return TRAJ;
  }
  function colonoEm(i, t) {
    const L = trajetorias().out[i], f = clamp(t / DT, 0, L.length - 1.001), n = Math.floor(f), q = f - n, a = L[n], b = L[n + 1];
    return { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), h: a.h + angN(b.h - a.h) * q, d: lerp(a.d, b.d, q), vel: lerp(a.vel, b.vel, q),
             anda: q < 0.5 ? a.anda : b.anda, a: q < 0.5 ? a.a : b.a, z: b.z != null && a.z != null ? lerp(a.z, b.z, q) : (q < 0.5 ? a.z : b.z),
             liga: lerp(a.liga, b.liga, q), cola: a.cola };
  }
  function pessoas(t, s) {
    const etapa = etapaEm(t).e.id;
    OB.colonos.forEach((c, i) => {
      const sem = i * 1.7, cor = TRAJES[i % TRAJES.length], C = colonoEm(i, t);
      const p = [C.x, C.y], olhar = C.h;
      let acao = C.a, mov = null;
      if (C.anda) { acao = C.a === 'carregar' ? 'carregar' : 'andar'; mov = { passo: C.d, v: clamp(C.vel / VMAX, 0.35, 1) }; }
      const zChao = zc(p[0], p[1]), z = C.z != null ? lerp(zChao, C.z, clamp(C.liga)) : zChao;
      if (acao === 'soldar' && !mov && Math.floor(t * 4 + i) % 5) {
        const hx = p[0] + Math.cos(olhar) * 0.42, hy = p[1] + Math.sin(olhar) * 0.42;
        FX.push({ tipo: 'faisca', p: [hx, hy, z + 0.9], t, semente: i + 11 });
      }
      ULTIMA_CAIXA = null;
      const cabeca = pessoa(p[0], p[1], z, cor, olhar, acao, t, sem, mov);
      if (acao === 'carregar' && ULTIMA_CAIXA && etapa === 'casco' && (i === 2 || i === 3)) caixa3(ULTIMA_CAIXA[0] - 0.22, ULTIMA_CAIXA[1] - 0.22, ULTIMA_CAIXA[2] + 0.02, ULTIMA_CAIXA[0] + 0.22, ULTIMA_CAIXA[1] + 0.22, ULTIMA_CAIXA[2] + 0.06, '#b9bfcc', { topo: '#d8dce8' });
      TAGS.push({ p: cabeca, nome: c.nome, cor });
      FOCO.pessoas[i] = soma(cabeca, [0, 0, -0.6]);
    });
    if (s.lia) {   // Dra. Lia: porta → escada → teto
      const L = s.lia, st = s.tc - E('telescopio').ini, T7 = plano().tel;
      let z = L.z, acao = L.a, o = L.o, mov = null;
      if (L.zEsc != null) z = lerp(zMalha(L.x, L.y), L.zt, clamp(L.zEsc));
      if (z == null) z = zc(L.x, L.y);
      if (acao === 'andar') mov = { passo: L.passo, v: 0.8 };
      else {
        const noite = s.noite > 0.3;
        acao = ['voo', 'convite'].includes(etapa) ? 'festa' : noite ? 'lanterna' : st < T7.fresta[1] ? 'chave' : st < T7.festa ? 'tablet' : 'sinalizar';
        o = noite ? Math.atan2(TD[1], TD[0]) : 0;
      }
      const cab = pessoa(L.x, L.y, z, '#f3eefe', o, acao, t, 3.3, mov);
      TAGS.push({ p: cab, nome: 'Dra. Lia', cor: '#8fe6ff' });
    }
  }

  // ---------------------------------------------------------------- câmera: plano "cru" por instante + média no tempo
  function camCru(tc) {
    const { e, k } = etapaEm(tc), s = estado(tc), id = e.id, P = plano();
    const c = { tx: 0, ty: 0, tz: ZM, zoom: 27, pitch: 0.4, Y: 0.9 };
    if (id === 'escavar' || id === 'abertura') {
      const g = s.escG, kk = id === 'abertura' ? 0 : k, b = bump(kk, 0.3, 0.55);
      Object.assign(c, { tx: g.x * 0.5, ty: g.y * 0.45, tz: 0.9, zoom: 27 + 12 * b, pitch: 0.52 - 0.12 * b, Y: 0.85 + 0.35 * kk });
    } else if (id === 'estacas') {
      const R = s.robo;
      Object.assign(c, { tx: R.x * 0.55, ty: R.y * 0.3, tz: ZB + 0.4, zoom: 36, pitch: 0.48, Y: 1.2 + 0.35 * k });
      const r1 = P.robo.seg.find((g) => g.tipo === 'rosca');
      if (r1) { const w = suave3(clamp(1 - Math.abs(tc - (r1.t0 + r1.t1) / 2) / 1.6)); c.zoom += 16 * w; c.pitch -= 0.15 * w; }
      if (tc >= P.vigas[0].t0 - 0.6) Object.assign(c, { tx: 0, ty: 0, tz: ZB + 0.2, zoom: 31, pitch: 0.5 });
      if (tc >= P.rolo.t0 - 0.6) Object.assign(c, { tx: s.rolo.c[0] * 0.5, ty: -0.3, tz: ZB + 0.2, zoom: 34, pitch: 0.46 });
    } else if (id === 'arcos') {
      const A = s.aranha;
      Object.assign(c, { tx: A.x * 0.45, ty: 0, tz: ZD + 1.5, zoom: 27, pitch: 0.36, Y: 1.45 - 0.45 * k });
      if (A.fase === 'baixa' || A.fase === 'aperta') { c.zoom = 33; c.tz = ZD + 1.0; c.tx = A.x * 0.8; }
    } else if (id === 'casco') {
      const p = s.plat, lado = p.y >= 0 ? 1 : -1, C = P.casco;
      Object.assign(c, { tx: p.x * 0.5, ty: lado * 0.5, tz: ZD + 0.8, zoom: 33, pitch: 0.42, Y: 0.8 });
      const vt = C.seg.find((g) => g.tipo === 'anda' && g.de === 8);
      if (vt && tc >= vt.t0) c.Y = lerp(0.8, 2.55, suave3(fracSeg(vt, tc)));
      if (tc >= C.paredes[0] - 0.4) Object.assign(c, { tx: 0, ty: -0.3, zoom: 29, Y: 2.55 + 0.2 * clamp((tc - C.paredes[0]) / 2) });
    } else if (id === 'janelas') Object.assign(c, { tx: XC1, ty: 0, tz: JZ1 + 0.1, zoom: 46, pitch: 0.4, Y: Math.PI / 2 + 0.15 });
    else if (id === 'painel') {
      Object.assign(c, { tx: 1.6, ty: -0.9, tz: ZD + 0.3, zoom: 30, pitch: 0.46, Y: 2.2 });
      if (s.cabo < 1) { const pt = s.cabo > 0 ? CABO[Math.min(2, 1 + Math.floor(s.cabo * 2))] : CABO[0]; c.tx = lerp(1.6, pt[0], 0.4); c.ty = lerp(-0.9, pt[1], 0.4); }
    } else if (id === 'telescopio') {
      const st = tc - e.ini, L = s.lia;
      Object.assign(c, { tx: DOMO[0], ty: 0, tz: ZR + 0.2, zoom: 44, pitch: 0.34, Y: 2.45 + 0.3 * k });
      if (st < 4.8 && L) { c.tx = lerp(L.x, DOMO[0], 0.3); c.ty = L.y * 0.6; c.tz = ZD + 0.9; c.zoom = 36; }
      const w = suave3(clamp((st - P.tel.tubo[0]) / 1.2) * (1 - clamp((st - P.tel.festa) / 1.5)));
      c.zoom += 18 * w; c.pitch -= 0.1 * w;
    } else if (id === 'terra') Object.assign(c, { tx: XC0 - 1.0, ty: 0, tz: ZD + 1.3, zoom: 30, pitch: 0.22, Y: YAW_TERRA });
    else Object.assign(c, { tz: ZM, zoom: id === 'voo' ? 26 : 27, pitch: id === 'voo' ? 0.36 : 0.4, Y: YAW_TERRA });
    return c;
  }
  // média gaussiana com amostras numa grade FIXA no tempo (não presas ao quadro): os pesos mudam continuamente,
  // então nenhuma mudança de plano vira degrau; cada ponto da grade é calculado uma vez só.
  const CAM_PASSO = 0.2, CAM_SIG = 0.85, CAM_RAIO = 12, CAM_GRADE = new Map();
  let CAM_OB = null;
  function camGrade(n) {
    if (CAM_OB !== OB) { CAM_GRADE.clear(); CAM_OB = OB; }
    if (!CAM_GRADE.has(n)) {
      const ab = E('abertura'), t0 = ab ? ab.fim : 0;
      CAM_GRADE.set(n, camCru(clamp(n * CAM_PASSO, t0, OB.duracao)));
    }
    return CAM_GRADE.get(n);
  }
  function planoDeC(id, s) {
    if (id === 'abertura') return { tx: 0, ty: 0, tz: ZM, zoom: 27, pitch: 0.4 };
    const acc = { tx: 0, ty: 0, tz: 0, zoom: 0, pitch: 0, Y: 0 }, n0 = Math.floor(s.tc / CAM_PASSO);
    let wt = 0;
    for (let n = n0 - CAM_RAIO; n <= n0 + CAM_RAIO + 1; n++) {
      const dtau = n * CAM_PASSO - s.tc, w = Math.exp(-(dtau * dtau) / (2 * CAM_SIG * CAM_SIG)), c = camGrade(n);
      for (const key in acc) acc[key] += c[key] * w;
      wt += w;
    }
    for (const key in acc) acc[key] /= wt;
    return { tx: acc.tx, ty: acc.ty, tz: acc.tz, zoom: acc.zoom, pitch: acc.pitch, yaw: acc.Y - (0.75 + s.tc * 0.045) };
  }

  // ---------------------------------------------------------------- por cima da cena: sala de controle e ocular
  function sala(t, alfa, nTelas) {
    if (alfa <= 0) return;
    const X0 = 110, Y0 = 470, LW2 = W - 220, LH2 = 420;
    ctx.save(); ctx.globalAlpha = alfa;
    caixa(X0 - 12, Y0 - 66, LW2 + 24, LH2 + 84, 0.95, COR.agua);
    texto('DENTRO DO MÓDULO', W / 2, Y0 - 32, 22, '#ffffff', { contorno: false });
    ret(X0, Y0, LW2, LH2, '#1c1733');
    for (let x = X0 + 20; x < X0 + LW2; x += 90) ret(x, Y0, 4, LH2 * 0.62, '#2a2346');
    const tw = 240, th = 108, gx = (LW2 - 3 * tw) / 4;
    for (let n = 0; n < 6; n++) {
      const cx = X0 + gx + (n % 3) * (tw + gx), cy = Y0 + 26 + Math.floor(n / 3) * (th + 18), q = nTelas - n;
      ret(cx - 6, cy - 6, tw + 12, th + 12, '#4a4466');
      if (q <= 0) { ret(cx, cy, tw, th, '#0c0a18'); continue; }
      if (q < 0.25) { for (let i = 0; i < 70; i++) ret(cx + hash(i, Math.floor(t * 20), n) * (tw - 6), cy + hash(i + 9, Math.floor(t * 20), n) * (th - 6), 6, 6, hash(i, n, 3) > 0.5 ? '#c9ced9' : '#4a4466'); continue; }
      ret(cx, cy, tw, th, '#0f2a2a');
      const tipo = n % 4;
      if (tipo === 0) { for (let i = 0; i < 10; i++) { const h = (0.25 + 0.6 * hash(i, n, 1)) * (0.5 + 0.5 * Math.sin(t * 2 + i)) * (th - 20); ret(cx + 10 + i * 22, cy + th - 8 - h, 14, h, '#4ed37a'); } }
      else if (tipo === 1) { const rx = cx + tw / 2, ry = cy + th / 2, a = t * 2.4; for (let i = 0; i < 18; i++) ret(rx + Math.cos(a) * i * 2.6 - 2, ry + Math.sin(a) * i * 2.6 - 2, 4, 4, '#3fd0c9'); ret(rx - 3, ry - 3, 6, 6, '#ffffff'); ret(rx + 20, ry - 18, 6, 6, '#ffc83d'); }
      else if (tipo === 2) { for (let i = 0; i < 7; i++) ret(cx + 20 + hash(i, 2, n) * (tw - 40), cy + 14 + hash(i, 5, n) * (th - 28), 10, 10, i === 3 ? '#3f8efc' : '#c9ced9'); if (Math.floor(t * 3) % 2) ret(cx + tw / 2, cy + th / 2, 8, 8, '#ff4d4d'); }
      else { for (let i = 0; i < 5; i++) ret(cx + 12, cy + 12 + i * 18, 40 + ((hash(i + Math.floor(t * 3), n, 4) * 160) | 0), 8, '#8fe6ff'); }
    }
    const my = Y0 + LH2 - 120;
    ret(X0 + 40, my, LW2 - 80, 34, '#6b6f86'); ret(X0 + 40, my, LW2 - 80, 6, '#c9ced9');
    ret(X0 + 60, my + 34, LW2 - 120, 70, '#4a4466');
    for (let i = 0; i < 24; i++) ret(X0 + 70 + i * 32, my + 12, 14, 10, nTelas > 0 && (Math.floor(t * 4) + i * 7) % 5 ? ['#e04f5f', '#4ed37a', '#ffc83d'][i % 3] : '#2a2140');
    texto(`TELAS ${Math.min(6, Math.floor(nTelas))}/6`, W / 2, Y0 + LH2 - 30, 26, nTelas >= 6 ? COR.ok : COR.ouro, { contorno: true });
    ctx.restore();
  }
  const EST_OC = Array.from({ length: 60 }, (_, i) => [hash(i, 1, 6), hash(i, 2, 6), hash(i, 3, 6)]);
  function ocular(t, alfa, foco) {
    if (alfa <= 0) return;
    const cx = W / 2, cy = 760, R0 = 330;
    ctx.save(); ctx.globalAlpha = alfa;
    ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(cx, cy, R0 + 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a4466'; ctx.beginPath(); ctx.arc(cx, cy, R0 + 26, 0, 7); ctx.arc(cx, cy, R0 + 6, 0, 7, true); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, R0, 0, 7); ctx.clip();
    ctx.fillStyle = '#05040c'; ctx.fillRect(cx - R0, cy - R0, 2 * R0, 2 * R0);
    for (const [a, b, c] of EST_OC) { ctx.globalAlpha = alfa * (0.4 + 0.6 * c); ret(cx - R0 + a * 2 * R0, cy - R0 + b * 2 * R0, 4, 4, c > 0.8 ? '#ffe9b0' : '#ffffff'); }
    ctx.globalAlpha = alfa;
    const borra = (1 - foco) * 26, tx = cx - 30, ty = cy + 10, rT = 46;
    for (let n = 0; n < (foco < 1 ? 4 : 1); n++) {
      const ox = Math.cos(n * 1.6) * borra, oy = Math.sin(n * 1.6) * borra;
      ctx.globalAlpha = alfa * (foco < 1 ? 0.35 : 1);
      ctx.fillStyle = '#3f8efc'; ctx.beginPath(); ctx.arc(tx + ox, ty + oy, rT, 0, 7); ctx.fill();
      ctx.fillStyle = '#4ed37a'; ctx.fillRect(tx + ox - 20, ty + oy - 14, 22, 18); ctx.fillRect(tx + ox + 8, ty + oy + 8, 16, 14);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(tx + ox - 30, ty + oy - 34, 40, 8); ctx.fillRect(tx + ox + 2, ty + oy + 26, 26, 6);
      ctx.fillStyle = '#c9ced9'; ctx.beginPath(); ctx.arc(tx + 120 + ox, ty - 60 + oy, 14, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = alfa;
    const g = ctx.createRadialGradient(tx, ty, rT * 0.8, tx, ty, rT * 2.2);
    g.addColorStop(0, 'rgba(120,180,255,0.35)'); g.addColorStop(1, 'rgba(120,180,255,0)');
    ctx.fillStyle = g; ctx.fillRect(tx - rT * 3, ty - rT * 3, rT * 6, rT * 6);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = alfa * clamp((foco - 0.8) / 0.2);
    texto('A TERRA', cx - 30, cy + 120, 34, '#8fe6ff');
    texto('LUA', cx + 90, cy - 105, 22, '#c9ced9');
    ctx.restore();
  }
  function sobreCena(t, s) {
    const { e, k } = etapaEm(t), entra = (a, b) => clamp((k - a) / 0.05) * (1 - clamp((k - b) / 0.05));
    if (e.id === 'painel') sala(t, entra(0.42, 0.97), s.telas);
    if (e.id === 'terra') ocular(t, s.ocular, s.foco);
  }

  function hudExtra(t, e, k) {
    const s = estado(t), y = 400, P = plano();
    if (e.id === 'escavar' && k > 0.06) {
      const pct = Math.round(clamp(s.escD / (2 * RETA + CURVA)) * 100);
      caixa(240, y, W - 480, 120, 0.9, pct >= 100 ? COR.ok : COR.ouro);
      texto(pct >= 100 ? 'TERRENO PLANO' : `FAIXA ${s.escG.faixa >= 1 ? 2 : 1}/2`, W / 2, y + 40, 26, '#ffffff', { contorno: false });
      ret(300, y + 78, W - 600, 20, COR.borda); ret(300, y + 78, (W - 600) * pct / 100, 20, COR.ok);
    }
    if (e.id === 'estacas' && k > 0.03) {
      const R = s.robo, n = R.est.filter((x) => x.f === 'pronta').length, rosca = R.est.find((x) => x.f === 'rosca');
      if (t < P.vigas[0].t0 - 0.3) {
        const trava = rosca && rosca.q > 0.86;
        caixa(200, y, W - 400, 140, 0.9, trava ? COR.ok : '#e04f5f');
        texto(`ESTACAS ${n}/6`, W / 2, y + 36, 28, '#ffffff', { contorno: false });
        texto(trava ? 'TRAVOU NA ROCHA!' : rosca ? 'TORQUE' : 'POSICIONANDO...', W / 2, y + 76, 22, trava ? '#e8fff0' : '#ffe0a0', { contorno: false });
        ret(270, y + 104, W - 540, 18, COR.borda);
        ret(270, y + 104, (W - 540) * (rosca ? Math.pow(rosca.q, 1.6) : 0), 18, trava ? COR.ok : COR.ouro);
      } else {
        const vg = s.vigas.filter((q) => q >= 1).length, piso = t >= P.rolo.t0 - 0.3;
        caixa(240, y, W - 480, 110, 0.9, s.roloDes >= 1 ? COR.ok : COR.agua);
        texto(piso ? (s.roloDes >= 1 ? 'PISO PRONTO' : 'DESENROLANDO O PISO') : `VIGAS ${vg}/4`, W / 2, y + 55, 28, '#ffffff', { contorno: false });
      }
    }
    if (e.id === 'arcos' && k > 0.03) {
      const n = s.aranha.pares.reduce((a, q) => a + (q >= 1 ? 2 : 0), 0);
      caixa(240, y, W - 480, 110, 0.9, n >= 4 ? COR.ok : COR.ouro);
      texto(`ARCOS ${n}/4`, W / 2, y + 55, 30, '#ffffff', { contorno: false });
    }
    if (e.id === 'casco' && k > 0.03) {
      caixa(240, y, W - 480, 110, 0.9, s.placas >= PLACAS ? COR.ok : COR.agua);
      texto(s.placas < PLACAS ? `PLACAS ${s.placas}/${PLACAS}` : 'PAREDES DAS PONTAS', W / 2, y + 55, 28, '#ffffff', { contorno: false });
    }
    if (e.id === 'janelas' && k > 0.1) {
      caixa(200, y, W - 400, 130, 0.9, COR.agua);
      texto('VIDRO TRIPLO', W / 2, y + 40, 30, '#ffffff', { contorno: false });
      texto('VÁCUO ENTRE AS CAMADAS', W / 2, y + 88, 22, '#8fe6ff', { contorno: false });
    }
    if (e.id === 'janelas' && k > 0.8 && Math.floor(t * 3) % 4 !== 0) texto('LÁ FORA: −60 °C', W / 2, y + 190, 40, '#8fe6ff');
    if (e.id === 'painel' && k > 0.36 && k < 0.42) texto('ENERGIA CHEGANDO!', W / 2, y + 60, 44, COR.ok);
    if (e.id === 'telescopio' && k > 0.05) {
      const st = t - e.ini, T7 = P.tel;
      caixa(220, y, W - 440, 110, 0.9, s.tel >= 1 ? COR.ok : COR.ouro);
      texto(st < T7.fecha[0] ? 'SUBINDO NO TETO' : s.cupula < 1 ? 'FECHANDO A CÚPULA' : s.tel <= 0 ? 'ABRINDO A FRESTA' : s.tel < 1 ? 'MIRANDO O CÉU' : 'TELESCÓPIO PRONTO', W / 2, y + 55, 28, '#ffffff', { contorno: false });
    }
  }

  OBRAS.comando = {
    estado, montar, planoDe: planoDeC, closes: {},
    pesos: { escavar: 0.1, estacas: 0.18, arcos: 0.17, casco: 0.18, janelas: 0.09, painel: 0.13, telescopio: 0.15 },
    abertura: [['O MÓDULO', 70], ['DE COMANDO', 70], ['EM MARTE?', 70]],
    hudExtra, sobreCena,
  };
})();
