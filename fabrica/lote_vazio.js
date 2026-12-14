// Teaser da loja "O lote vazio" (lote_vazio.py): um lote sem nada ganha casa, foguete, rover, bandeira e cachorro.
// Tudo com os modelos REAIS da loja e do Mundo ao vivo (arte_nova.js), no mapa real da colônia. Sem preço na tela.
(() => {
  const A = ARTE, CS = 16, BL = 32, CT = { x: 5, y: -8 }, R0 = 14;
  let LV = null, CASAS = new Set(), RES = [], CAPA = false;
  const FOTOS = {};
  const suave = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const fx = (v, a, b) => clamp((v - a) / (b - a));
  const hashN = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const el = (x, y, rx, ry, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, 7); ctx.fill(); };
  const etapa = (id) => LV.etapas.find((e) => e.id === id);
  const palavra = (id, ini) => { const e = etapa(id), w = (e.palavras || []).find((q) => q.p.toLowerCase().startsWith(ini)); return w ? w.i : e.ini + 1; };
  const coresDe = (seed) => { const g = gerarSprite(seed); return { acento: g[7][4] || '#3f8efc', acento2: g[9][4] || '#3f8efc' }; };
  // colono do lote: sem nome (não pode parecer que alguém comprou o que não comprou)
  const AZUL = '#3f8efc', DONO = { acento: AZUL, acento2: '#1f4f9c' }, LUXO = { acento: '#eef1f6', acento2: '#eef1f6', luxo: true };

  // lote 1 (o da história) e lote 2 (o seu), em px do mundo
  const CAP = { x: 136, y: 158 }, FOG = { x: 113, y: 191 }, ROV = { x: 196, y: 201 }, BAN = { x: 177, y: 180 };
  const L1 = { x0: 98, y0: 160, x1: 212, y1: 212 }, L2 = { x0: -28, y0: 160, x1: 74, y1: 212 };
  const VIZ = { com: { x: 240, y: 196 }, est: { x: 268, y: 200 }, out: { x: 298, y: 197 } };

  // ---------------------------------------------------------------- mapa
  const dist = (x, y) => Math.max(Math.abs(x - CT.x), Math.abs(y - CT.y));
  function rua(x, y) {
    const dx = x - CT.x, dy = y - CT.y, d = dist(x, y), m = LV.mundo;
    if (d > R0) return null;
    if (d === R0) return 'anel';
    if (!((dx === 0 && (dy <= -3 || dy >= 2)) || dy === 2)) return null;
    return [m.base, m.praca, ...m.obras].some((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h) ? null : 'avenida';
  }
  const livre = (x, y) => !RES.some((r) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1) && !(dist(x, y) >= R0 - 3 && dist(x, y) <= R0 + 3);
  const blocos = new Map();
  function bloco(bx, by, res) {
    const k = `${bx},${by},${res}`;
    let c = blocos.get(k);
    if (!c) {
      if (blocos.size > 20) { for (const v of blocos.values()) v.width = v.height = 0; blocos.clear(); }
      blocos.set(k, c = A.blocoTerrenoNovo(bx, by, BL, CS, res, livre, (x, y) => CASAS.has(`${x},${y}`), rua));
    }
    return c;
  }
  /** o: extra(poe, luzes), chao() (pinta no chão), noite 0..1, casa(x, y, i) luz 0..1 */
  function mapa(cx, cy, z, t, o = {}) {
    const tx = W / 2 - cx * z, ty = H / 2 - cy * z, m = LV.mundo, esc = Math.min(10, Math.ceil(z * 1.2));
    A.modoLonge(99);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#b8603c'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(z, 0, 0, z, tx, ty); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const v = { x0: -tx / z, y0: -ty / z, x1: (W - tx) / z, y1: (H - ty) / z }, TB = BL * CS, res = z >= 4.6 ? 4 : z >= 2 ? 2 : 1;
    const fora = (x, y, g = 45) => x < v.x0 - g || x > v.x1 + g || y < v.y0 - g || y > v.y1 + g;
    for (let by = Math.floor(v.y0 / TB); by <= Math.floor(v.y1 / TB); by++) for (let bx = Math.floor(v.x0 / TB); bx <= Math.floor(v.x1 / TB); bx++) {
      const b = bloco(bx, by, res);
      ctx.drawImage(b, 0, 0, b.width, b.height, bx * TB, by * TB, TB + 0.3, TB + 0.3);
    }
    for (const c of m.crateras || []) if (!fora(c.x * CS, c.y * CS, c.r * 2)) A.crateraBatizadaNova(ctx, c.x * CS + 8, c.y * CS + 8, c.r, c.id);
    A.pracaNova(ctx, m.praca, t);
    const portao = (l, p) => (l === 'n' || l === 's') ? Math.floor(p / CS) === CT.x : Math.floor(p / CS) === CT.y + 2;
    A.muroNovo(ctx, (CT.x - 12) * CS, (CT.y - 12) * CS, (CT.x + 13) * CS, (CT.y + 13) * CS, portao, t, v, null);
    if (o.chao) o.chao();
    const at = [], poe = (y, d) => at.push({ y, d }), luzes = [];
    for (const ob of m.obras) poe((ob.y + ob.h) * CS, () => A.predioNovo(ctx, ob, 1, true, esc, t));
    const b = m.base;
    poe((b.y + b.h) * CS - 4, () => A.moduloPousoNovo(ctx, b, true, true, esc, t));
    m.colonos.forEach((p, i) => {
      const hx = p.x * CS, hy = p.y * CS;
      if (fora(hx, hy)) return;
      const cor = coresDe(p.seed), ac = o.casa ? o.casa(hx + 8, hy + 8, i) : hashN(i, 9) > 0.35 ? 1 : 0;
      poe(hy + 14, () => A.habitacaoNova(ctx, hx, hy, cor.acento, ac > 0.4, esc, t));
      if (ac > 0) luzes.push([hx + 8, hy + 7, 17, ac]);
      const hor = Math.abs(p.y - CT.y) >= Math.abs(p.x - CT.x), q = (t * (0.1 + hashN(i, 4) * 0.07) + hashN(i, 3) * 9) % 2, ida = q < 1, off = ((ida ? q : 2 - q) - 0.5) * 36;
      const gx = hx + 8 + (hor ? off : 0), gy = hy + 23 + (hor ? 0 : off);
      poe(gy, () => A.astronautaNovo(ctx, gx, gy, hor ? (ida ? 'l' : 'o') : (ida ? 's' : 'n'), 'anda', t * 7 + i, cor, true, t));
    });
    if (o.extra) o.extra(poe, luzes);
    at.sort((p, q) => p.y - q.y);
    for (const a of at) a.d();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // hora do dia: pôr do sol (quente) ou noite (azul), depois as luzes por cima
    const n = o.noite || 0, g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, `rgba(255,170,90,${0.2 * (1 - n)})`); g.addColorStop(1, `rgba(130,30,40,${0.16 * (1 - n)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (n > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = n; ctx.fillStyle = '#6a66b0'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
      for (const [lx, ly, r, a, cor] of luzes) {
        const sx = tx + lx * z, sy = ty + ly * z, R = r * z;
        if (sx < -R || sx > W + R || sy < -R || sy > H + R) continue;
        const q = ctx.createRadialGradient(sx, sy, 0, sx, sy, R), c = cor || '255,185,95';
        q.addColorStop(0, `rgba(${c},${Math.min(1, 0.62 * a * n)})`); q.addColorStop(0.35, `rgba(${c},${Math.min(1, 0.24 * a * n)})`); q.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = q; ctx.fillRect(sx - R, sy - R, R * 2, R * 2);
      }
      ctx.restore();
    }
    const vin = ctx.createRadialGradient(W / 2, H / 2, W * 0.5, W / 2, H / 2, H * 0.68);
    vin.addColorStop(0, 'rgba(20,6,10,0)'); vin.addColorStop(1, 'rgba(20,6,10,0.5)');
    ctx.fillStyle = vin; ctx.fillRect(0, 0, W, H);
  }

  // ---------------------------------------------------------------- peças da história
  function demarcacao(l, t, forca = 1, pulsa = 0) {   // estacas e fita: o lote está livre
    if (forca <= 0) return;
    ctx.save(); ctx.globalAlpha = forca;
    if (pulsa) { ctx.fillStyle = `rgba(255,200,61,${0.12 + 0.1 * Math.sin(t * 5)})`; ctx.fillRect(l.x0, l.y0, l.x1 - l.x0, l.y1 - l.y0); }
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 0.7; ctx.setLineDash([4, 3]); ctx.lineDashOffset = pulsa ? -t * 8 : 0;
    ctx.strokeRect(l.x0, l.y0, l.x1 - l.x0, l.y1 - l.y0); ctx.setLineDash([]);
    for (const [x, y] of [[l.x0, l.y0], [l.x1, l.y0], [l.x0, l.y1], [l.x1, l.y1]]) {
      el(x + 0.8, y + 0.3, 2, 0.8, 'rgba(40,12,6,0.4)'); ctx.fillStyle = '#e8ebf1'; ctx.fillRect(x - 0.6, y - 6, 1.2, 6);
      const w = Math.sin(t * 6 + x) * 0.6;
      ctx.fillStyle = '#e8742a'; ctx.beginPath(); ctx.moveTo(x + 0.6, y - 6); ctx.lineTo(x + 5, y - 4.6 + w); ctx.lineTo(x + 0.6, y - 3); ctx.fill();
    }
    ctx.restore();
  }
  function redemoinho(x, y, t, a) {   // pequeno redemoinho de poeira
    if (a <= 0) return;
    ctx.save();
    for (let i = 0; i < 70; i++) {
      const h = ((i / 70) + t * 0.5) % 1, r = 1.5 + h * 8, q = t * 9 + i * 2.4;
      ctx.globalAlpha = a * 0.34 * (1 - h);
      el(x + Math.cos(q) * r + Math.sin(t * 2 + h * 4) * 2, y - h * 30 + Math.sin(q) * r * 0.28, 1.1 + h * 1.8, 0.7 + h, '#f2c095');
    }
    ctx.restore();
  }
  function poeira(x, y, dt, dur, raio, n = 26, s = 1) {   // anel de poeira de um impacto
    if (dt < 0 || dt > dur) return;
    const q = dt / dur;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + hashN(i, s), r = raio * saida(q) * (0.6 + hashN(i, s + 1) * 0.5);
      ctx.globalAlpha = 0.5 * (1 - q); el(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.32 - q * 3, 1.5 + q * 4, 1 + q * 2.4, '#eab98f');
    }
    ctx.restore();
  }
  function faiscas(x, y, dt, n, cor) {
    if (dt < 0 || dt > 0.9) return;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * hashN(i, 5), v = 14 + hashN(i, 6) * 22, f = 1 - dt / 0.9;
      ctx.globalAlpha = f; el(x + Math.cos(a) * v * dt, y + Math.sin(a) * v * dt + 26 * dt * dt, 0.6 * f, 0.6 * f, cor);
    }
    ctx.restore();
  }
  function capsula(t, k, luz) {   // sobe da plataforma para o topo, atrás de uma linha de luz
    if (k <= 0) return;
    const { x, y } = CAP, topo = lerp(y + 37, y - 15, k);
    ctx.save();
    if (k < 1) { ctx.beginPath(); ctx.rect(x - 8, topo, 50, y + 40 - topo); ctx.clip(); }
    A.capsulaNova(ctx, x, y, 'classica', AZUL, luz, 12, t);
    ctx.restore();
    if (k < 1) {
      const meia = lerp(18, 9, k), g = ctx.createLinearGradient(0, topo - 3, 0, topo + 3);
      g.addColorStop(0, 'rgba(255,200,110,0)'); g.addColorStop(0.5, 'rgba(255,236,190,0.95)'); g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g; ctx.fillRect(x + 16 - meia, topo - 3, meia * 2, 6);
      for (let i = 0; i < 9; i++) { const q = (t * 3 + hashN(i, 2)) % 1; el(x + 16 + (hashN(i, 1) - 0.5) * meia * 2, topo + q * 6, 0.4, 0.4, '#fff2c4'); }
    }
  }
  function foguete(t, tp) {   // pousa de pé na plataforma; a torre de serviço sobe depois. tp = hora do toque no chão
    const { x, y } = FOG, d = t - tp;
    if (d < -1.5) return;
    if (d > 1) { A.fogueteNovo(ctx, x, y, t, AZUL); return; }
    const parte = (pts, dy = 0) => {
      ctx.save(); ctx.translate(0, dy); ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b)));
      ctx.closePath(); ctx.clip(); A.fogueteNovo(ctx, x, y, t, AZUL); ctx.restore();
    };
    ctx.save(); ctx.globalAlpha = fx(d, -1.5, -1.2); parte([[-14, -2.6], [14, -2.6], [14, 6], [-14, 6]]); ctx.restore();
    const alt = d < 0 ? 150 * Math.pow(-d / 1.5, 2) : 0, sobe = suave(fx(d, 0.1, 0.9));
    if (sobe > 0) parte([[3.4, -27.5 * sobe], [12, -27.5 * sobe], [12, -2.6], [3.4, -2.6]]);
    if (d < 0.1) {   // chama do motor
      const L = (9 + Math.sin(t * 60) * 1.6) * (d < -0.12 ? 1 : 0.4), yb = y - 3 - alt;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const [w, l, c] of [[3.2, 1.2, 'rgba(255,110,30,0.5)'], [2.1, 0.95, 'rgba(255,180,70,0.8)'], [1, 0.6, '#fffbe0']]) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w, yb); ctx.quadraticCurveTo(x - w * 0.7, yb + L * l * 0.6, x, yb + L * l); ctx.quadraticCurveTo(x + w * 0.7, yb + L * l * 0.6, x + w, yb); ctx.fill();
      }
      ctx.restore();
    }
    parte([[-7, -35], [3.4, -35], [3.4, -12.6], [5.4, -12.6], [5.6, -2.6], [-7, -2.6]], -alt);
    for (let i = 0; i < 4; i++) poeira(x, y, d + 0.8 - i * 0.22, 1.3, 26, 18, i + 3);
  }
  function bandeira(t, d) {   // o mastro sobe do chão
    if (d < 0) return;
    const k = saida(fx(d, 0, 0.7));
    ctx.save(); ctx.beginPath(); ctx.rect(BAN.x - 8, BAN.y - 30, 34, 33); ctx.clip();
    A.bandeiraNova(ctx, BAN.x, BAN.y + 30 * (1 - k), t, ['#009c3b', '#ffdf00', '#002776'], 'br');
    ctx.restore(); poeira(BAN.x, BAN.y, d, 0.6, 8, 12, 9);
  }
  const TETO = ROV.y - 19.6;
  /** O lote com tudo pronto (cenas do fim). */
  function lotePronto(t, poe, luzes) {
    poe(CAP.y + 30, () => capsula(t, 1, true));
    poe(FOG.y, () => foguete(t, -99));
    poe(BAN.y, () => bandeira(t, 9));
    poe(ROV.y, () => A.roverNovo(ctx, ROV.x, ROV.y, -1, t, false, null));
    poe(ROV.y + 6, () => A.petNovo(ctx, ROV.x + 2, TETO, { especie: 'cachorro', seed: 0, dir: -1, t, pose: 'sentado' }));
    poe(204, () => A.astronautaNovo(ctx, 168, 204, 's', 'ceu', 0, LUXO, true, t));
    luzes.push([CAP.x + 16, CAP.y + 14, 34, 1], [FOG.x, FOG.y - 14, 18, 0.6, '255,150,90']);
  }
  function vizinhos(t, poe, luzes) {
    poe(VIZ.com.y, () => A.comercioNovo(ctx, VIZ.com.x, VIZ.com.y, t, '#e04f5f'));
    poe(VIZ.est.y, () => A.estatuaNova(ctx, VIZ.est.x, VIZ.est.y, 3, 12));
    poe(VIZ.out.y, () => A.outdoorNovo(ctx, VIZ.out.x, VIZ.out.y, t, 'OPERAÇÃO MARTE ZERO'));
    luzes.push([VIZ.com.x, VIZ.com.y - 8, 26, 0.8], [VIZ.est.x, VIZ.est.y - 16, 24, 0.6, '255,205,100'], [VIZ.out.x, VIZ.out.y - 16, 28, 0.5, '70,210,200']);
  }

  // ---------------------------------------------------------------- cenas
  function cena(t) {
    const es = LV.etapas, e = es.find((q) => t < q.fim) || es[es.length - 1], id = e.id, dt = t - e.ini, k = fx(t, e.ini, e.fim);
    if (id === 'vazio') {
      const q = saida(dt / 2.6), z = lerp(3.4, 9.2, q);
      mapa(lerp(120, 155, q), lerp(90, 174, q), z, t, { chao: () => demarcacao(L1, t), extra: (poe) => poe(190, () => redemoinho(lerp(80, 225, k), 190, t, 1)) });
    } else if (id === 'chega') {
      const tl = palavra('chega', 'luz'), anda = fx(dt, 0, 1.7), px = lerp(86, 152, anda), kc = suave(fx(t, e.ini + 1.5, tl - 0.15)), ac = t >= tl;
      mapa(155, 174, 9.2, t, {
        noite: 0.85 * suave(fx(t, e.ini + 0.6, tl - 0.2)),
        chao: () => {
          demarcacao(L1, t, 1 - fx(dt, 1, 1.7));
          const a = saida(fx(dt, 0.9, 1.6));   // aplaina o terreno antes da plataforma
          if (a > 0) { ctx.globalAlpha = 0.85; el(152, 185, 25 * a, 10 * a, '#a9694a'); el(152, 184.4, 23 * a, 8.8 * a, '#c08463'); ctx.globalAlpha = 1; poeira(152, 186, dt - 0.9, 0.9, 30, 24, 2); }
        },
        extra: (poe, luzes) => {
          poe(CAP.y + 30, () => capsula(t, kc, ac));
          poe(206, () => A.astronautaNovo(ctx, px, 206, anda < 1 ? 'l' : 'n', anda < 1 ? 'anda' : kc < 1 ? 'tablet' : 'ceu', t * 9, DONO, true, t));
          if (ac) { const f = saida((t - tl) / 0.35) * (1 + 0.25 * Math.max(0, 1 - (t - tl) * 2)); luzes.push([152, 173, 40, f], [152, 194, 22, f * 0.3]); }
        },
      });
    } else if (id === 'itens') {
      const tf = palavra('itens', 'foguete') + 0.25, tr = palavra('itens', 'rover') + 0.25, tc = palavra('itens', 'cachorro');
      const perto = suave(fx(t, tc + 0.1, tc + 1.5)), treme = Math.max(0, 1 - Math.abs(t - tf) / 0.45) * 0.7;
      mapa(lerp(155, 186, perto) + Math.sin(t * 70) * treme, lerp(174, 184, perto) + Math.cos(t * 61) * treme, lerp(9.2 + 0.5 * suave(k), 13.5, perto), t, {
        noite: 0.85 * (1 - suave(fx(dt, 0, 0.8))),   // amanhece
        extra: (poe, luzes) => {
          luzes.push([152, 173, 40, 1]);
          poe(CAP.y + 30, () => capsula(t, 1, true));
          poe(FOG.y, () => foguete(t, tf));
          poe(BAN.y, () => bandeira(t, t - tr - 0.75));
          const q = saida(fx(t, tr - 1.3, tr)), rx = lerp(290, ROV.x, q), anda = t < tr - 0.12;   // chega dirigindo
          if (q > 0) poe(ROV.y, () => { A.roverNovo(ctx, rx, ROV.y, -1, t, anda, t < tr + 0.35 ? AZUL : null); poeira(ROV.x, ROV.y, t - tr + 0.1, 0.8, 20, 16, 4); });
          if (t > tr + 0.35) poe(204, () => {   // desce já de Traje Espacial
            const s = saida((t - tr - 0.35) / 0.5);
            A.astronautaNovo(ctx, lerp(181, 168, s), 204, s < 0.97 ? 'o' : 's', s < 0.97 ? 'anda' : 'ceu', t * 10, LUXO, true, t);
            faiscas(168, 196, t - tr - 0.8, 16, '#ffe08a');
          });
          // o cachorro: corre atrás da bola, salta no teto do rover e senta lá em cima
          const c0 = tc - 0.35, c1 = tc + 0.75, c2 = tc + 1.2, pet = (x, y, dir, pose) => A.petNovo(ctx, x, y, { especie: 'cachorro', seed: 0, dir, t, pose });
          if (t > c0) poe(ROV.y + 6, () => {
            const bx = 138 + (t - c0) * 62;
            if (bx < 260) A.bolaNova(ctx, bx, 211, Math.abs(Math.sin((t - c0) * 8)) * 5);
            if (t < c1) pet(lerp(92, 182, fx(t, c0, c1)), 211, 1, 'correndo');
            else if (t < c2) { const j = fx(t, c1, c2); pet(lerp(182, ROV.x + 2, j), lerp(211, TETO, j) - Math.sin(j * Math.PI) * 13, 1, 'correndo'); }
            else pet(ROV.x + 2, TETO, -1, 'sentado');
          });
        },
      });
    } else if (id === 'longe') {
      const a = suave(fx(k, 0, 0.42)), b = suave(fx(k, 0.36, 1)), raio = 40 + 620 * Math.pow(fx(dt, 0.5, (e.fim - e.ini) * 0.85), 1.6);
      const z = Math.exp(lerp(lerp(Math.log(13.5), Math.log(6), a), Math.log(2.15), b)), cx = lerp(lerp(186, 236, a), 88, b), cy = lerp(lerp(184, 180, a), 4, b);
      const onda = (x, y) => clamp((raio - Math.hypot(x - 152, y - 180)) / 30);   // as luzes acendem em onda, a partir do lote
      mapa(cx, cy, z, t, { noite: 0.92 * suave(dt / 1.1), casa: onda, extra: (poe, luzes) => {
        lotePronto(t, poe, luzes); vizinhos(t, poe, luzes);
        for (const o of [...LV.mundo.obras, LV.mundo.base]) { const x = (o.x + o.w / 2) * CS, y = (o.y + o.h / 2) * CS; luzes.push([x, y, 34, 0.6 * onda(x, y)]); }
      } });
    } else if (id === 'sozinho') cenaEpisodios(dt);
    else cenaConvite(t, dt, e);
  }
  function cenaEpisodios(dt) {   // três trechos reais dos episódios, um embaixo do outro
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b1233'); g.addColorStop(1, '#0c0818');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    LV.trechos.forEach((tr, i) => {
      const d = dt - i * 0.62, a = saida(d / 0.4);
      if (d <= 0) return;
      const f = FOTOS[i][Math.min(FOTOS[i].length - 1, Math.floor(d * EP.fps))], y = 120 + i * 420, x = (1 - a) * (i % 2 ? -W : W);
      ctx.drawImage(f, x, y, W, 400); ctx.fillStyle = ['#e8742a', '#ffc83d', '#45d3c8'][i]; ctx.fillRect(x, y + 394, W, 6);
      ctx.font = `24px ${FONTE}`; const w = ctx.measureText(tr.rotulo).width + 36;
      ctx.fillStyle = '#140f26e6'; ctx.fillRect(x + 30, y + 24, w, 50); texto(tr.rotulo, x + 30 + w / 2, y + 51, 24, '#ffffff', { contorno: false });
    });
  }
  function cenaConvite(t, dt, e) {
    const tl = palavra('convite', 'loja'), tf = e.fala_fim + 0.15, q = suave(dt / 3.2);
    mapa(lerp(88, 23, q), lerp(4, 176, q), Math.exp(lerp(Math.log(2.15), Math.log(8.6), q)), t,
      { chao: () => demarcacao(L2, t, 1, 1), extra: (poe, luzes) => { lotePronto(t, poe, luzes); vizinhos(t, poe, luzes); } });
    const loja = saida((t - tl + 0.25) / 0.45), fim = saida((t - tf) / 0.45);
    if (t < tl - 0.1) {
      const a = saida((dt - 0.5) / 0.35);
      if (a > 0) { ctx.save(); ctx.translate(W / 2, 420); ctx.scale(a, a); texto('QUAL VAI SER', 0, -45, 58, '#ffffff'); texto('A SUA MARCA?', 0, 45, 66, COR.ouro); ctx.restore(); }
    }
    if (loja > 0 && fim < 1) {   // a loja de verdade, num tablet da colônia
      const x = 120, w = 840, h = 826, y = lerp(H + 50, 400, loja) - fim * 1500;
      ctx.save(); ctx.shadowColor = '#000c'; ctx.shadowBlur = 60; ctx.fillStyle = '#2a2f38'; ctx.beginPath(); ctx.roundRect(x - 26, y - 26, w + 52, h + 52, 44); ctx.fill(); ctx.restore();
      ctx.strokeStyle = '#e8742a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x - 26, y - 26, w + 52, h + 52, 44); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.clip(); ctx.drawImage(FOTOS.loja, 0, 0, 1080, 1062, x, y, w, h); ctx.restore();
    }
    if (fim > 0) {
      ctx.globalAlpha = fim * 0.6; ctx.fillStyle = '#0c0616'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalAlpha = fim; ctx.translate(W / 2, 800); ctx.scale(0.7 + fim * 0.3, 0.7 + fim * 0.3);
      texto('OPERAÇÃO', 0, -70, 74, '#ffffff'); texto('MARTE ZERO', 0, 40, 94, COR.ouro);
      ctx.fillStyle = '#e8742a'; ctx.fillRect(-300, 130, 600, 8);
      texto('LOJA DA COLÔNIA', 0, 210, 46, '#ffffff'); texto('LINK NA BIO', 0, 290, 34, COR.agua);
      ctx.restore(); ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- legenda (até 3 palavras, a falada em dourado)
  let BLOCOS = [];
  function prepararTextos() {
    const bs = [];
    for (const e of LV.etapas) {
      let at = [], n = 0;
      const fecha = () => { if (at.length) bs.push(at); at = []; n = 0; };
      for (const w of e.palavras || []) {
        if (at.length && (n + w.p.length + 1 > 20 || at.length >= 3)) fecha();
        at.push(w); n += w.p.length + 1;
        if (/[.!?:,]$/.test(w.p) && n >= 6) fecha();
      }
      fecha();
    }
    BLOCOS = bs.map((b, j) => ({ b, ini: b[0].i, fim: Math.min(bs[j + 1] ? bs[j + 1][0].i : 1e9, b[b.length - 1].f + 0.5) }));
  }
  function legenda(t) {
    const x = BLOCOS.find((q) => t >= q.ini && t < q.fim);
    if (!x) return;
    const pal = x.b.map((w) => w.p.toUpperCase()), atual = x.b.filter((w) => t >= w.i).pop();
    let s = 64;
    ctx.font = `${s}px ${FONTE}`;
    const larg = (li) => ctx.measureText(li.map((i) => pal[i]).join(' ')).width;
    let ls = [pal.map((_, i) => i)];
    if (larg(ls[0]) > W - 120 && pal.length > 1) ls = pal.length === 3 && larg([0, 1]) <= W - 120 ? [[0, 1], [2]] : [[0], pal.slice(1).map((_, i) => i + 1)];
    const p = 1 + 0.16 * (1 - saida((t - x.ini) / 0.13));
    ctx.save(); ctx.translate(W / 2, 1490); ctx.scale(p, p);
    ls.forEach((li, n) => {
      s = 64; ctx.font = `${s}px ${FONTE}`;
      while (larg(li) > W - 100) { s -= 2; ctx.font = `${s}px ${FONTE}`; }
      const y = (n - (ls.length - 1) / 2) * 86, esp = ctx.measureText(' ').width;
      let xx = -larg(li) / 2;
      li.forEach((i) => {
        ctx.font = `${s}px ${FONTE}`; const w = ctx.measureText(pal[i]).width;
        texto(pal[i], xx, y, s, x.b[i] === atual ? COR.ouro : '#ffffff', { alinhar: 'left', maxW: 9999 }); xx += w + esp;
      });
    });
    ctx.restore();
  }
  function desenharLote(t) {
    cena(t); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    legenda(t);
    const pr = clamp((t - (LV.duracao - 0.35)) / 0.35);
    if (pr > 0) { ctx.globalAlpha = pr; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
  const foto = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error('imagem ' + src)); i.src = src; });
  window.carregarLote = async function (info) {
    LV = info; CASAS = new Set(LV.mundo.colonos.map((p) => `${p.x},${p.y}`));
    RES = [LV.mundo.base, LV.mundo.praca, ...LV.mundo.obras].map((o) => ({ x0: o.x - 1, y0: o.y - 1, x1: o.x + o.w + 1, y1: o.y + o.h + 1 }));
    for (const c of LV.mundo.crateras || []) { const r = c.r / CS + 1; RES.push({ x0: c.x - r, y0: c.y - r, x1: c.x + r, y1: c.y + r }); }
    RES.push({ x0: -3, y0: 8, x1: 22, y1: 15 });   // faixa dos lotes: sem pedras nem crateras sorteadas
    FOTOS.loja = await foto(LV.loja);
    for (const [i, tr] of LV.trechos.entries()) FOTOS[i] = await Promise.all(tr.fotos.map(foto));
    prepararTextos();
    return { quadros: Math.ceil(LV.duracao * EP.fps) };
  };
  window.desenharLote = desenharLote;
  window.quadroLote = (i) => { desenharLote(i / EP.fps); return cv.toDataURL('image/jpeg', 0.92); };
  window.capaLote = () => {
    mapa(155, 168, 8.6, 1.4, { chao: () => demarcacao(L1, 1.4), extra: (poe) => poe(190, () => redemoinho(165, 192, 1.4, 1.4)) });
    const g = ctx.createLinearGradient(0, 0, 0, 820); g.addColorStop(0, 'rgba(8,5,20,0.9)'); g.addColorStop(1, 'rgba(8,5,20,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 820);
    texto('ESSE LOTE', W / 2, 400, 84, '#ffffff'); texto('TÁ VAZIO...', W / 2, 520, 92, COR.ouro);
    return cv.toDataURL('image/png');
  };
})();
