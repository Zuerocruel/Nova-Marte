import { faixaDoZoom, predioNovo } from '@/lib/arte-nova';

/**
 * Construções da capa, vistas de lado e apoiadas em y = `base` (a capa posiciona e amplia cada uma).
 * Comando, Enfermaria e os prédios do fundo são os do mapa; a estufa de prateleiras e a oficina aberta são próprias da capa.
 * `s` = tempo em segundos; `nitidez` = pixels de tela por unidade (escolhe a resolução das peças guardadas do mapa).
 */
export const ESC_MAPA = 0.85;   // tamanho dos prédios do mapa dentro da capa
export function rnd(s: number) { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function pecasDaCapa(x: CanvasRenderingContext2D, s: number, base: number, nitidez: number, parado: boolean) {
  const circ = (a: number, b: number, r: number, cor: string | CanvasGradient) => { x.fillStyle = cor; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const caixa = (a: number, b: number, w: number, h: number, r: number, cor: string | CanvasGradient) => { x.fillStyle = cor; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  const vert = (y0: number, y1: number, ...cores: string[]) => { const g = x.createLinearGradient(0, y0, 0, y1); cores.forEach((cc, i) => g.addColorStop(i / (cores.length - 1), cc)); return g; };
  const brilho = (a: number, b: number, r: number, cor: string, al: number) => {
    const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = al; circ(a, b, r, g); x.globalAlpha = 1;
  };
  const metal = (a: number, w: number) => { const g = x.createLinearGradient(0, a, 0, a + w); g.addColorStop(0, '#9aa2b2'); g.addColorStop(1, '#4a505e'); return g; };
  const corpoBranco = (y0: number, h: number) => vert(y0, y0 + h, '#ffffff', '#eef1f5', '#c9cfd9', '#9ea5b4');
  const sombraChao = (cx: number, w: number) => { x.fillStyle = 'rgba(30,10,5,0.35)'; x.beginPath(); x.ellipse(cx, base + 0.8, w / 2, 1.6, 0, 0, 7); x.fill(); };
  const janelaRedonda = (a: number, b: number, r: number, acesa: boolean) => {
    circ(a, b, r + 0.5, '#5d6575'); circ(a, b, r, acesa ? '#ffd98a' : '#2a3a52');
    if (acesa) brilho(a, b, r * 3, '#ffd27a', 0.35); circ(a - r * 0.35, b - r * 0.35, r * 0.3, 'rgba(255,255,255,0.7)');
  };

  const estufa = (ox: number) => {   // túnel de vidro com prateleiras de cultivo e luz rosa
    const w = 32, h = 15, cx = ox + w / 2;
    sombraChao(cx, w + 4);
    caixa(ox - 1, base - 2.6, w + 2, 2.8, 0.6, metal(base - 2.6, 2.8));
    // dentro: luz de cultivo e duas prateleiras com plantas
    x.save(); x.beginPath(); x.ellipse(cx, base - 2.4, w / 2, h, 0, Math.PI, 0); x.closePath(); x.clip();
    x.fillStyle = vert(base - h, base, 'rgba(255,120,200,0.32)', 'rgba(60,140,110,0.25)'); x.fillRect(ox, base - h - 2, w, h + 2);
    for (const [py, alt] of [[base - 3, 5.5], [base - 9, 4.2]]) {
      caixa(ox + 3, py, w - 6, 0.9, 0.3, '#6d7484');
      for (let q = ox + 4.5; q < ox + w - 4; q += 2.6) {
        const hh = alt * (0.7 + rnd(q + py) * 0.45);
        for (let f2 = 0; f2 < 4; f2++) {
          x.fillStyle = f2 % 2 ? '#3f9a4a' : '#6fd07a';
          x.beginPath(); x.ellipse(q + (f2 - 1.5) * 0.7, py - hh * (0.35 + f2 * 0.15), 1.1, hh * 0.32, (f2 - 1.5) * 0.4, 0, 7); x.fill();
        }
        if (rnd(q * 3 + py) > 0.45) circ(q + 0.4, py - hh * 0.45, 0.55, '#ff5a4a');
      }
    }
    caixa(ox + 4, base - h + 2.2, w - 8, 0.7, 0.35, '#ffb4e6'); brilho(cx, base - h + 3, 12, '#ff8ad8', 0.35);
    x.restore();
    // vidro, costelas e caixilho
    const vg = x.createLinearGradient(ox, base - h, ox + w, base); vg.addColorStop(0, 'rgba(230,255,250,0.5)'); vg.addColorStop(0.5, 'rgba(160,230,215,0.18)'); vg.addColorStop(1, 'rgba(120,200,190,0.35)');
    x.fillStyle = vg; x.beginPath(); x.ellipse(cx, base - 2.4, w / 2, h, 0, Math.PI, 0); x.closePath(); x.fill();
    x.strokeStyle = '#c9cfd9'; x.lineWidth = 0.55;
    for (let q = 1; q < 8; q++) { const px2 = ox + (w * q) / 8, yy = base - 2.4 - h * Math.sqrt(1 - Math.pow((px2 - cx) / (w / 2), 2)); x.beginPath(); x.moveTo(px2, base - 2.4); x.lineTo(px2, yy); x.stroke(); }
    x.lineWidth = 0.4; x.beginPath(); x.ellipse(cx, base - 2.4, w / 2, h * 0.55, 0, Math.PI, 0); x.stroke();
    x.strokeStyle = '#eef1f5'; x.lineWidth = 0.9; x.beginPath(); x.ellipse(cx, base - 2.4, w / 2, h, 0, Math.PI, 0); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(cx - 2, base - 3, w / 2 - 4, h - 3, 0, Math.PI * 1.12, Math.PI * 1.32); x.stroke();
    // eclusa na ponta e caixa d'água
    caixa(ox + w - 1, base - 8, 5, 8, 1, corpoBranco(base - 8, 8)); caixa(ox + w + 0.4, base - 6.6, 2.2, 6.4, 0.6, '#5d6575'); circ(ox + w + 2.6, base - 3.4, 0.25, '#4ed37a');
    caixa(ox - 5, base - 7, 4, 7, 1.6, vert(base - 7, base, '#5b8fd6', '#2e5a9a')); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(ox - 4.4, base - 6.2, 0.8, 5);
  };

  const capsula = (ox: number, cor: string, luz: boolean) => {   // cápsula de pouso de lado: cone com escudo térmico
    const w = 14, cx = ox + w / 2;
    sombraChao(cx, w + 2);
    x.strokeStyle = '#6d7484'; x.lineWidth = 0.7;
    for (const d of [-1, 1]) { x.beginPath(); x.moveTo(cx + d * 4.5, base - 3); x.lineTo(cx + d * 7.2, base); x.stroke(); caixa(cx + d * 7.2 - 1, base - 0.5, 2, 0.8, 0.3, '#5d6575'); }
    x.fillStyle = vert(base - 4, base - 1, '#3a2a24', '#1d1512'); x.beginPath(); x.ellipse(cx, base - 2.6, w / 2, 1.6, 0, 0, 7); x.fill();
    const cg = x.createLinearGradient(ox, 0, ox + w, 0); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.55, '#e6e9ef'); cg.addColorStop(1, '#9ea5b4');
    x.fillStyle = cg; x.beginPath(); x.moveTo(ox, base - 2.8); x.lineTo(cx - 3, base - 14); x.quadraticCurveTo(cx, base - 15.6, cx + 3, base - 14); x.lineTo(ox + w, base - 2.8); x.closePath(); x.fill();
    x.save(); x.clip(); x.fillStyle = cor; x.fillRect(ox, base - 7.4, w, 1.3); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(cx + 2, base - 16, 6, 14); x.restore();
    x.strokeStyle = 'rgba(80,88,104,0.35)'; x.lineWidth = 0.25; for (const yy of [base - 5, base - 10]) { x.beginPath(); x.moveTo(ox + 1, yy); x.lineTo(ox + w - 1, yy); x.stroke(); }
    janelaRedonda(cx - 1.4, base - 10.6, 1.4, luz);
    caixa(cx + 1.4, base - 6.2, 2.6, 3.4, 0.6, '#9aa2b2'); caixa(cx + 1.8, base - 5.8, 1.8, 2.6, 0.4, '#5d6575');
    caixa(cx - 1, base - 15.8, 2, 1.4, 0.5, '#5d6575'); x.strokeStyle = '#8a92a2'; x.lineWidth = 0.35; x.beginPath(); x.moveTo(cx, base - 15.8); x.lineTo(cx + 0.5, base - 19); x.stroke();
    if (Math.floor(s * 1.4 + ox) % 2 === 0) circ(cx + 0.5, base - 19.2, 0.45, '#ff5a4a');
  };

  // Prédios com O MESMO desenho do mapa (dono 13/12: têm que ser iguais), só sem a plataforma.
  // `w`/`h` = área em casas (16 px); no mapa o prédio se apoia em y = h*16 - 4.
  const doMapa = (tipo: string, w = 3, h = 3) => (ox: number) => {
    x.save(); x.translate(ox - 4 * ESC_MAPA, base - (h * 16 - 4) * ESC_MAPA); x.scale(ESC_MAPA, ESC_MAPA);
    predioNovo(x, { tipo, x: 0, y: 0, w, h, semPlataforma: true }, 1, true, faixaDoZoom(nitidez * ESC_MAPA), s);
    x.restore();
  };

  const oficina = (ox: number) => {   // oficina de robôs ABERTA: hangar sem a parede da frente, peças, braço soldando
    const w = 34, h = 19, top = base - h, cx = ox + w / 2;
    sombraChao(cx, w + 4);
    // fundo do hangar (interior escuro com luz quente da lâmpada)
    caixa(ox, top + 2, w, h - 2, 1, vert(top, base, '#3a3f4a', '#23262d'));
    const lz = x.createRadialGradient(cx, top + 5, 1, cx, top + 9, 16); lz.addColorStop(0, 'rgba(255,214,150,0.45)'); lz.addColorStop(1, 'rgba(255,214,150,0)');
    x.fillStyle = lz; x.fillRect(ox, top + 2, w, h - 2);
    x.strokeStyle = 'rgba(255,255,255,0.06)'; x.lineWidth = 0.3; for (let q = ox + 4; q < ox + w; q += 4) { x.beginPath(); x.moveTo(q, top + 3); x.lineTo(q, base); x.stroke(); }
    // prateleira de ferramentas e peças no fundo
    caixa(ox + 2.5, top + 6, 9, 0.7, 0.2, '#6d7484');
    for (let q = 0; q < 4; q++) { x.strokeStyle = '#b8bfcc'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(ox + 3.5 + q * 2.2, top + 6.7); x.lineTo(ox + 3.5 + q * 2.2, top + 9.5); x.stroke(); }
    // robô Formiga em montagem no cavalete, com uma roda faltando
    caixa(cx - 6, base - 3, 12, 3, 0.4, '#5d6575');
    caixa(cx - 5.5, base - 8.4, 11, 4.4, 1.6, vert(base - 8.4, base - 4, '#ffd06a', '#d99a1e'));
    caixa(cx - 4.8, base - 9.6, 7, 1.4, 0.5, '#2a2f38'); x.fillStyle = 'rgba(69,211,200,0.7)'; x.fillRect(cx - 4.4, base - 9.3, 6.2, 0.8);
    for (const q of [-3.6, 3.6]) { circ(cx + q, base - 4.2, 1.7, '#2a2f38'); circ(cx + q, base - 4.2, 0.7, '#8a92a2'); }
    circ(cx + 2.4, base - 7.2, 0.6, '#45d3c8'); circ(cx + 3.8, base - 7.2, 0.6, '#45d3c8');
    // braço robótico de solda com faíscas
    const ang = -0.9 + Math.sin(s * 1.3) * 0.15;
    const bx0 = ox + w - 6, by0 = base - 1, j1x = bx0 - 3.5, j1y = by0 - 8, j2x = j1x + Math.cos(Math.PI + ang) * 6, j2y = j1y + Math.sin(Math.PI - ang) * 2.4 + 2;
    caixa(bx0 - 2, by0 - 1.5, 4, 2, 0.5, '#4a505e');
    x.strokeStyle = '#f06a2c'; x.lineCap = 'round'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx0, by0 - 1); x.lineTo(j1x, j1y); x.lineTo(j2x, j2y); x.stroke();
    circ(j1x, j1y, 0.9, '#5d6575'); circ(bx0, by0 - 1, 0.9, '#5d6575');
    const ponta = { x: j2x - 0.8, y: j2y + 0.6 };
    if (Math.sin(s * 9) > -0.3) {
      brilho(ponta.x, ponta.y, 6, '#bfe8ff', 0.8); circ(ponta.x, ponta.y, 0.8, '#ffffff');
      for (let q = 0; q < 9; q++) {
        const vida = (s * 2.2 + q * 0.13) % 1, ang2 = -Math.PI * (0.15 + rnd(q + Math.floor(s * 2.2 + q * 0.13) * 7) * 0.7);
        const px2 = ponta.x + Math.cos(ang2) * vida * 7, py2 = ponta.y + Math.sin(ang2) * vida * 5 + vida * vida * 6;
        circ(px2, py2, 0.32 * (1 - vida) + 0.08, `rgba(255,${200 + Math.round(55 * (1 - vida))},120,${1 - vida})`);
      }
    }
    // peças no chão: rodas, engrenagem e caixas
    circ(ox + 4, base - 1.6, 1.6, '#2a2f38'); circ(ox + 4, base - 1.6, 0.6, '#8a92a2'); circ(ox + 6.8, base - 1.4, 1.3, '#2a2f38');
    x.save(); x.translate(ox + 9.8, base - 1.6); x.rotate(s * 0.5); x.fillStyle = '#8a92a2';
    for (let q = 0; q < 8; q++) { x.rotate(Math.PI / 4); x.fillRect(-0.35, -1.7, 0.7, 0.8); } circ(0, 0, 1.2, '#8a92a2'); circ(0, 0, 0.45, '#3a3f4a'); x.restore();
    caixa(ox + w - 12, base - 3, 3.4, 3, 0.3, '#b07a3c'); x.strokeStyle = '#7a4f22'; x.lineWidth = 0.25; x.strokeRect(ox + w - 12, base - 3, 3.4, 3);
    // estrutura: pilares, telhado inclinado e porta de enrolar levantada (listrada)
    x.fillStyle = corpoBranco(top, h); x.fillRect(ox - 1, top + 1, 2.2, h - 1); x.fillRect(ox + w - 1.2, top + 1, 2.2, h - 1);
    x.fillStyle = vert(top - 2, top + 3, '#eef1f5', '#a9b0be'); x.beginPath(); x.moveTo(ox - 2.5, top + 2.6); x.lineTo(ox + 3, top - 2.2); x.lineTo(ox + w - 3, top - 2.2); x.lineTo(ox + w + 2.5, top + 2.6); x.closePath(); x.fill();
    x.fillStyle = '#f06a2c'; x.fillRect(ox - 2, top + 1.6, w + 4, 1);
    x.save(); x.beginPath(); x.rect(ox + 1.2, top + 2.6, w - 2.4, 2.2); x.clip();
    for (let q = ox - 4; q < ox + w + 4; q += 2.4) { x.fillStyle = '#ffb547'; x.beginPath(); x.moveTo(q, top + 4.8); x.lineTo(q + 1.2, top + 4.8); x.lineTo(q + 2.4, top + 2.6); x.lineTo(q + 1.2, top + 2.6); x.closePath(); x.fill(); }
    x.restore(); x.fillStyle = 'rgba(20,24,32,0.55)'; x.fillRect(ox + 1.2, top + 2.6, w - 2.4, 0.5);
    caixa(cx - 4, top - 1.6, 8, 1.6, 0.4, '#2a2f38'); x.fillStyle = '#ffb547'; x.font = '700 1.3px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OFICINA', cx, top - 0.75);
    x.strokeStyle = '#6d7484'; x.lineWidth = 0.3; x.beginPath(); x.moveTo(cx, top + 4.8); x.lineTo(cx, top + 6); x.stroke(); caixa(cx - 1.4, top + 6, 2.8, 0.8, 0.3, '#ffe9a0');
  };

  const foguete = (fx: number) => {   // foguete na plataforma (o mesmo da capa antiga, agora maior que as cápsulas)
    const fy = base - 2;
    x.fillStyle = 'rgba(30,10,5,0.35)'; x.beginPath(); x.ellipse(fx + 1, fy + 3.4, 12, 1.6, 0, 0, 7); x.fill();
    caixa(fx - 10.5, fy, 21, 3, 1, vert(fy, fy + 3, '#5d6068', '#2a2c32'));
    for (const d of [-8, 7]) { brilho(fx + d + 1, fy + 1.4, 2.4, '#ffd04a', 0.5 + 0.5 * Math.sin(s * 3 + d)); circ(fx + d + 1, fy + 1.4, 0.5, '#ffe9a8'); }
    x.fillStyle = metal(fy - 30, 30); x.fillRect(fx + 7, fy - 30, 1.4, 30); x.fillRect(fx + 2.6, fy - 22, 4.6, 0.7);
    x.strokeStyle = '#6d7484'; x.lineWidth = 0.3; for (let q = 0; q < 28; q += 3) { x.beginPath(); x.moveTo(fx + 7, fy - q); x.lineTo(fx + 8.4, fy - q - 3); x.stroke(); }
    if (Math.floor(s * 1.2) % 2) circ(fx + 7.7, fy - 30.6, 0.6, '#ff5a3c');
    x.fillStyle = '#c64f24';
    for (const d of [-1, 1]) { x.beginPath(); x.moveTo(fx + 0.5 + d * 2.4, fy - 9); x.quadraticCurveTo(fx + 0.5 + d * 5, fy - 4, fx + 0.5 + d * 5, fy); x.lineTo(fx + 0.5 + d * 2.4, fy - 1); x.closePath(); x.fill(); }
    const cg = x.createLinearGradient(fx - 2, 0, fx + 3, 0); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.6, '#e4e6f0'); cg.addColorStop(1, '#9ea5b4');
    caixa(fx - 2, fy - 20, 5, 20, 1, cg);
    x.fillStyle = vert(fy - 27, fy - 19, '#ff8a4a', '#c64f24'); x.beginPath(); x.moveTo(fx - 2, fy - 19.5); x.quadraticCurveTo(fx - 1.6, fy - 25, fx + 0.5, fy - 27); x.quadraticCurveTo(fx + 2.6, fy - 25, fx + 3, fy - 19.5); x.closePath(); x.fill();
    x.fillStyle = '#f06a2c'; x.fillRect(fx - 2, fy - 10, 5, 1);
    circ(fx + 0.5, fy - 14, 1.5, '#2a2f38'); circ(fx + 0.5, fy - 14, 1.1, '#45d3c8'); circ(fx + 0.1, fy - 14.4, 0.35, '#e6fbff');
    if (!parado) { const fl = 1.5 + (Math.sin(s * 30) + 1) * 0.6; x.fillStyle = vert(fy - 1, fy + fl, '#fff6d0', 'rgba(255,150,60,0)'); x.beginPath(); x.ellipse(fx + 0.5, fy - 0.5 + fl / 2, 1.3, fl / 2 + 0.3, 0, 0, 7); x.fill(); }
  };

  return { estufa, capsula, oficina, foguete, doMapa };
}
