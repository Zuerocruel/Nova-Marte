import {
  astronautaNovo, bandeiraNova, blocoTerrenoNovo, bolaNova, capsulaNova, caixaNova, comercioNovo, crateraBatizadaNova, estatuaNova, fogueteNovo,
  habitacaoNova, modoLonge, outdoorNovo, petNovo, roverNovo,
} from '@/lib/arte-nova';
import { coresDaBandeira } from '@/lib/colonia-arte';
import trajesEspeciais from '@/lib/trajes-pagos.json';

/**
 * Cenas da loja. Todo objeto vem de lib/arte-nova.ts, as MESMAS funções que o Mundo ao vivo chama em components/Mundo.tsx:
 * aqui só se escolhe ampliação, luz e fundo. Produto novo sem cena própria aparece como a caixa de suprimentos, igual ao mapa.
 */
type Ctx = CanvasRenderingContext2D;
export type Escolha = { opcao?: string; texto?: string; slug?: string };
/** Caixa ocupada pelo objeto em unidades do mapa, relativa ao pé (0, 0). */
type Peca = { x0: number; x1: number; alto: number; baixo: number; desenha: (c: Ctx, t: number, e: Escolha) => void };

const COR = '#3f8efc';   // cor de exemplo da casa (no mapa é a cor do dono)
const TRAJE = { acento: '#f06a2c', acento2: '#2a5f9e' };
/** Roupa do colono de exemplo: traje especial (mesmos dados do mapa) ou o Traje Espacial de luxo. */
const roupaDe = (slug = '') => { const tj = trajesEspeciais.trajes.find((x) => x.slug === slug); return tj ? { ...TRAJE, especial: tj.traje } : { ...TRAJE, luxo: true }; };
const rnd = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const luzDe = (c: Ctx, x: number, y: number, r: number, cor: string, a = 1) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha *= a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
};

const pet = (especie: string, seed: number, dir: number, pose: string) => (c: Ctx, x: number, y: number, t: number) =>
  petNovo(c, x, y, { especie, seed, dir, t, pose, pulo: pose === 'pulando' ? Math.abs(Math.sin(t * 7)) * 2 : 0 });
const POSES = ['parado', 'sentado', 'pulando', 'parado', 'cocando', 'sentado'];

const PECAS: Record<string, Peca> = {
  foguete: { x0: -9.5, x1: 10, alto: 33, baixo: 3.5, desenha: (c, t) => fogueteNovo(c, 0, 0, t, COR) },
  outdoor: { x0: -13, x1: 13, alto: 26, baixo: 2.5, desenha: (c, t, e) => outdoorNovo(c, 0, 0, t, e.texto?.trim() || 'SEU TEXTO AQUI') },
  bandeira: { x0: -4, x1: 13.5, alto: 26, baixo: 2.5, desenha: (c, t, e) => bandeiraNova(c, 0, 0, t, coresDaBandeira(e.opcao || 'br', COR), e.opcao || 'br') },
  comercio: { x0: -13.5, x1: 14, alto: 23, baixo: 2.5, desenha: (c, t) => comercioNovo(c, 0, 0, t, '#f06a2c') },
  monumento: { x0: -9, x1: 10, alto: 27.5, baixo: 3, desenha: (c) => estatuaNova(c, 0, 0, 1, 4) },
  capsula: { x0: -18, x1: 19, alto: 37, baixo: 7, desenha: (c, t, e) => capsulaNova(c, -16, -27, e.opcao || 'classica', COR, true, 4, t) },
  rover: { x0: -14, x1: 14.5, alto: 24, baixo: 2.5, desenha: (c, t) => roverNovo(c, 0, 0, 1, t, false, TRAJE.acento) },
  traje: { x0: -5.5, x1: 5.5, alto: 15, baixo: 1.5, desenha: (c, t, e) => { const v = Math.floor(t / 3) % 4; astronautaNovo(c, 0, 0, v === 1 ? 'l' : v === 3 ? 'o' : 's', v % 2 ? 'anda' : v === 2 ? 'ceu' : 'parado', t * 6, roupaDe(e.slug), true, t); } },
  cratera: {
    x0: -19, x1: 19, alto: 22, baixo: 12,
    desenha: (c, t) => { crateraBatizadaNova(c, 0, 0, 15, 7); astronautaNovo(c, 4.6, -7.5, 'l', 'conversa', 0, TRAJE, true, t); },
  },
  pet: {
    x0: -13.5, x1: 13.5, alto: 14, baixo: 3.5,
    desenha: (c, t, e) => {
      if (e.opcao) { const p = POSES[Math.floor(t / 1.8) % POSES.length]; pet(e.opcao, 0, 1, p)(c, 0, 0, t); return; }
      pet('gato', 2, 1, 'sentado')(c, -8.4, -3.6, t); pet('macaco', 0, -1, 'parado')(c, 8.6, -3.6, t); pet('cachorro', 0, 1, Math.floor(t / 2.5) % 2 ? 'pulando' : 'parado')(c, -0.6, 1.6, t); bolaNova(c, 5.4, 2, 0);
    },
  },
  caixa: { x0: -6, x1: 7, alto: 10, baixo: 2, desenha: (c) => caixaNova(c, 0, 0, COR) },
};
const PET_SO: Peca = { ...PECAS.pet, x0: -6.5, x1: 6.5, alto: 11, baixo: 2 };

export function tipoDaCena(slug: string): string {
  if (/evento|furia/.test(slug)) return 'evento';
  if (/destaque/.test(slug)) return 'destaque';
  return Object.keys(PECAS).find((k) => slug.includes(k)) ?? 'caixa';
}

// ------------------------------------------------------------------ palco (fundo comum a todos os itens)
type Clima = { alto: string; meio: string; brasa: string; chao: string; fundo: string };
const PADRAO: Clima = { alto: '#121317', meio: '#23181a', brasa: '#c8683a', chao: '#8f4628', fundo: '#24140f' };
const CLIMAS: Record<string, Clima> = {
  poeira: { alto: '#3a1d12', meio: '#7a3a1c', brasa: '#d9823f', chao: '#8f4624', fundo: '#3a1b10' },
  meteoros: { alto: '#0f1016', meio: '#2a1518', brasa: '#c2502a', chao: '#6f3420', fundo: '#1a0f0f' },
  inverno: { alto: '#10151d', meio: '#22303f', brasa: '#8fb4cf', chao: '#b9c7d3', fundo: '#4a5a6b' },
  reator: { alto: '#16090b', meio: '#3a0f12', brasa: '#b3322a', chao: '#6a2a20', fundo: '#1c0c0c' },
  aliens: { alto: '#0b1113', meio: '#12231f', brasa: '#3f7a5c', chao: '#5a3a28', fundo: '#14110f' },
};
function palco(c: Ctx, W: number, H: number, yChao: number, k: Clima) {
  const hz = yChao - H * 0.13;
  let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, k.alto); g.addColorStop(0.62, k.meio); g.addColorStop(1, k.brasa);
  c.fillStyle = g; c.fillRect(0, 0, W, hz + 1);
  for (let i = 0; i < 34; i++) { c.globalAlpha = 0.16 + rnd(i) * 0.4; c.fillStyle = '#ffeeda'; c.fillRect(rnd(i + 50) * W, rnd(i + 90) * hz * 0.55, 1.1, 1.1); }
  c.globalAlpha = 1;
  luzDe(c, W * 0.5, hz, Math.max(W, H) * 0.42, k.brasa, 0.55);   // sol baixo atrás do objeto
  // chapadas ao longe, as mesmas formas da capa
  c.fillStyle = k.fundo; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(0, hz + 1);
  const p: [number, number][] = [[0, 0.1], [0.1, 0.1], [0.12, 0.05], [0.24, 0.045], [0.26, 0.012], [0.7, 0.012], [0.73, 0.06], [0.8, 0.06], [0.82, 0.15], [0.94, 0.155], [0.96, 0.08], [1, 0.075]];
  for (const [a, b] of p) c.lineTo(a * W, hz - b * H); c.lineTo(W, hz + 1); c.closePath(); c.fill(); c.globalAlpha = 1;
  g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, k.chao); g.addColorStop(1, k.fundo); c.fillStyle = g; c.fillRect(0, hz, W, H - hz);
  for (let i = 0; i < 26; i++) {   // ondulações e pedrinhas
    const f = rnd(i + 7), y = hz + 4 + f * f * (H - hz), r = (1.5 + rnd(i + 31) * 5) * (0.5 + f); c.fillStyle = i % 3 ? 'rgba(20,8,5,0.2)' : 'rgba(255,200,160,0.1)'; c.beginPath(); c.ellipse(rnd(i + 63) * W, y, r * 2.2, r * 0.6, 0, 0, 7); c.fill();
  }
}

/** Objeto em destaque, iluminado pelo pôr do sol da colônia. `zoom` 1 = cabe com respiro. */
export function cenaProduto(c: Ctx, W: number, H: number, dpr: number, t: number, slug: string, escolha: Escolha) {
  const e = { ...escolha, slug }, tipo = tipoDaCena(slug), yChao = H * 0.87;
  if (tipo === 'evento') return cenaEvento(c, W, H, dpr, t, e.opcao || 'meteoros');
  palco(c, W, H, yChao, tipo === 'destaque' ? { ...PADRAO, brasa: '#5a2d20' } : PADRAO);
  if (tipo === 'destaque') return cenaDestaque(c, W, H, dpr, t, yChao);
  const p = tipo === 'pet' && e.opcao ? PET_SO : PECAS[tipo], esc = Math.min((W * 0.84) / (p.x1 - p.x0), (H * 0.78) / p.alto, (H * 0.88) / (p.alto + p.baixo * 0.6), 26);
  const y = Math.min(yChao, H - p.baixo * esc - H * 0.03);
  modoLonge(9); c.save(); c.translate(W / 2 - ((p.x0 + p.x1) / 2) * esc, y); c.scale(esc, esc); p.desenha(c, t, e); c.restore();
}

function cenaDestaque(c: Ctx, W: number, H: number, dpr: number, t: number, y: number) {
  const s = Math.min(H / 24, W / 22), x = W / 2;
  modoLonge(9);
  c.save(); c.globalAlpha = 0.5; c.translate(x - 26 * s * 0.6, y - 6); c.scale(s * 0.5, s * 0.5); habitacaoNova(c, -9, -18, COR, true, 6, t); c.restore();
  c.save(); c.globalAlpha = 0.5; c.translate(x + 24 * s * 0.6, y - 6); c.scale(s * 0.5, s * 0.5); habitacaoNova(c, -9, -18, '#f4b400', true, 6, t); c.restore();
  const g = c.createLinearGradient(0, 0, 0, y); g.addColorStop(0, 'rgba(255,236,200,0.42)'); g.addColorStop(1, 'rgba(255,236,200,0.06)');
  c.fillStyle = g; c.beginPath(); c.moveTo(x - s * 0.8, 0); c.lineTo(x + s * 0.8, 0); c.lineTo(x + s * 6.4, y); c.lineTo(x - s * 6.4, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,236,200,0.28)'; c.beginPath(); c.ellipse(x, y, s * 6.4, s * 1.7, 0, 0, 7); c.fill();
  c.save(); c.translate(x, y); c.scale(s, s); astronautaNovo(c, 0, 0, 's', Math.floor(t / 2.4) % 2 ? 'ceu' : 'conversa', 0, TRAJE, true, t); c.restore();
  // visor da câmera do episódio
  const m = Math.min(W, H) * 0.08, l = m * 1.1; c.strokeStyle = 'rgba(255,240,224,0.75)'; c.lineWidth = 1.5; c.lineCap = 'butt';
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const px = a ? W - m : m, py = b ? H - m : m; c.beginPath(); c.moveTo(px + (a ? -l : l), py); c.lineTo(px, py); c.lineTo(px, py + (b ? -l : l)); c.stroke(); }
  if (Math.floor(t * 1.2) % 2 === 0) { c.fillStyle = '#ff5a4f'; c.beginPath(); c.arc(W - m * 1.9, m * 1.75, 4, 0, 7); c.fill(); }
}

function cenaEvento(c: Ctx, W: number, H: number, dpr: number, t: number, qual: string) {
  const y = H * 0.84, s = Math.min(H / 44, W / 58), x = W / 2;
  palco(c, W, H, y, CLIMAS[qual] ?? CLIMAS.meteoros);
  modoLonge(9);
  const apagao = qual === 'reator' && Math.sin(t * 2.6) > 0;
  const casas = Math.max(1, Math.ceil((W / s - 30) / 46)) * 2 + 1;   // tela larga: mais casas, não casas esticadas
  if (qual === 'meteoros') for (let i = 0; i < 9; i++) {
    const q = (t * (0.22 + rnd(i) * 0.12) + rnd(i + 20)) % 1, px = W * (rnd(i + 40) * 1.3) - q * W * 0.34 + 20, py = -20 + q * y * 0.85, L = H * (0.16 + rnd(i + 60) * 0.12);
    c.save(); c.globalAlpha = Math.min(1, (1 - q) * 3); const g = c.createLinearGradient(px + L * 0.62, py - L, px, py); g.addColorStop(0, 'rgba(255,170,90,0)'); g.addColorStop(1, 'rgba(255,232,190,0.95)'); c.strokeStyle = g; c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(px + L * 0.62, py - L); c.lineTo(px, py); c.stroke(); luzDe(c, px, py, 16, 'rgba(255,190,110,0.9)'); c.fillStyle = '#6b3a28'; c.beginPath(); c.arc(px, py, 2.6, 0, 7); c.fill(); c.restore();
  }
  if (qual === 'aliens') {   // luzes desconhecidas pairando atrás das chapadas
    const bx = x + Math.sin(t * 0.5) * W * 0.16, by = H * 0.24 + Math.sin(t * 1.1) * 5;
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, by, 0, y); g.addColorStop(0, 'rgba(120,255,190,0.34)'); g.addColorStop(1, 'rgba(120,255,190,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(bx - 12, by); c.lineTo(bx + 12, by); c.lineTo(bx + s * 9, y); c.lineTo(bx - s * 9, y); c.closePath(); c.fill();
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 13; luzDe(c, bx + a, by + Math.abs(i - 2) * 2, 15, 'rgba(150,255,200,0.9)', 0.5 + 0.5 * Math.sin(t * 5 + i)); } c.restore();
  }
  c.save(); c.translate(x, y); c.scale(s, s);
  for (let i = 0; i < casas; i++) { const k = i - (casas - 1) / 2, fundo = Math.abs(k) % 2 === 1; habitacaoNova(c, k * 23 - 8, fundo ? -21 : -17, ['#3f8efc', '#f4b400', '#2bb673', '#e04f5f'][i % 4], !apagao, s * dpr > 6 ? 12 : 6, t); }
  for (let i = 0; i < casas - 1; i++) {   // moradores correndo para o abrigo, ou olhando para o céu
    const k = i - (casas - 2) / 2, olha = qual === 'aliens' || (qual === 'meteoros' && i % 2 === 0), dx = olha ? 0 : Math.sin(t * 1.1 + i) * 4, dir = Math.cos(t * 1.1 + i) >= 0 ? 'l' : 'o';
    astronautaNovo(c, k * 23 + dx, 3, olha ? 'n' : dir, olha ? 'ceu' : 'anda', t * 8 + i, { acento: ['#f06a2c', '#00b8a9', '#9b59b6', '#f4b400'][i % 4], acento2: '#3f4656' }, true, t);
  }
  c.restore();
  if (qual === 'poeira') {
    c.fillStyle = 'rgba(214,126,66,0.26)'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { const v = 0.16 + rnd(i) * 0.3, px = ((rnd(i + 9) + t * v) % 1.3) * W * 1.1 - W * 0.15, py = H * (0.08 + rnd(i + 70) * 0.9) + Math.sin(t * 2 + i) * 5, r = H * (0.05 + rnd(i + 33) * 0.13); luzDe(c, px, py, r * 2, 'rgba(232,160,100,0.34)'); c.strokeStyle = 'rgba(255,214,170,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - r, py); c.lineTo(px + r, py + 2); c.stroke(); }
  } else if (qual === 'inverno') {
    c.fillStyle = 'rgba(160,200,230,0.1)'; c.fillRect(0, 0, W, H); c.fillStyle = '#f3faff';
    for (let i = 0; i < 90; i++) { const q = (rnd(i) + t * (0.07 + rnd(i + 5) * 0.1)) % 1; c.globalAlpha = 0.35 + rnd(i + 12) * 0.6; c.beginPath(); c.arc(((rnd(i + 41) + Math.sin(t * 0.7 + i) * 0.012 + q * 0.12) % 1) * W, q * H, 0.8 + rnd(i + 77) * 1.7, 0, 7); c.fill(); } c.globalAlpha = 1;
  } else if (qual === 'reator') {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.05 + 0.1 * Math.max(0, Math.sin(t * 2.6)); c.fillStyle = '#ff2a1c'; c.fillRect(0, 0, W, H); c.restore();
    for (let i = 0; i < 5; i++) { const q = (t * 0.25 + i / 5) % 1; luzDe(c, x + s * 12 + Math.sin(i * 2 + t) * 8 + q * 20, y - s * 16 - q * H * 0.4, 14 + q * 34, 'rgba(60,50,52,0.8)', 1 - q); }
  }
}

// ------------------------------------------------------------------ "na sua casa": o item no lote, no chão do mapa
const chao = new Map<number, HTMLCanvasElement>();
/** O item no tamanho real, no mesmo canto do lote em que o Mundo ao vivo coloca (components/Mundo.tsx, "itens da casa"). */
export function cenaLote(c: Ctx, W: number, H: number, dpr: number, t: number, slug: string, e: Escolha) {
  const s = Math.max(W / 112, H / 74), res = s * dpr > 3 ? 4 : 2, tipo = tipoDaCena(slug);
  let solo = chao.get(res);
  if (!solo) { solo = blocoTerrenoNovo(3, 9, 8, 16, res, () => false, () => false, (_x: number, y: number) => (y === 77 ? 'anel' : null)) as HTMLCanvasElement; chao.set(res, solo); }
  c.save(); c.translate(W / 2, H * 0.5); c.scale(s, s); c.drawImage(solo, -64, -64, 128, 128);
  modoLonge(s * dpr);
  const casa = { x: -8, y: -12 }, atores: { y: number; d: () => void }[] = [];
  const poe = (y: number, d: () => void) => atores.push({ y, d });
  const em = (x: number, y: number, d: (c: Ctx, t: number, e: Escolha) => void) => poe(y, () => { c.save(); c.translate(x, y); d(c, t, e); c.restore(); });
  if (tipo === 'capsula') poe(14, () => capsulaNova(c, -16, -14, e.opcao || 'classica', COR, true, 6, t));
  else poe(casa.y + 14, () => habitacaoNova(c, casa.x, casa.y, COR, true, 6, t));
  const anda = Math.sin(t * 0.45) * 20, vel = Math.cos(t * 0.45), dir = vel >= 0 ? 'l' : 'o', roupa = tipo === 'traje' ? roupaDe(slug) : TRAJE;
  if (tipo === 'rover') { const rx = Math.sin(t * 0.4) * 34; poe(27, () => roverNovo(c, rx, 27, Math.cos(t * 0.4) >= 0 ? 1 : -1, t, true, TRAJE.acento)); }
  else {
    poe(25, () => astronautaNovo(c, anda, 25, dir, 'anda', t * 7, roupa, true, t));
    if (tipo === 'pet') poe(26, () => pet(e.opcao || 'cachorro', 0, vel >= 0 ? 1 : -1, 'andando')(c, anda - (vel >= 0 ? 11 : -11), 26, t));
  }
  if (tipo === 'cratera') poe(-1, () => crateraBatizadaNova(c, 32, -2, 12, 7));
  else if (!['capsula', 'rover', 'traje', 'pet', 'evento', 'destaque'].includes(tipo)) em(casa.x - 3 - (tipo === 'outdoor' || tipo === 'comercio' ? 9 : 4), casa.y + 16, PECAS[tipo].desenha);
  atores.sort((a, b) => a.y - b.y).forEach((a) => a.d());
  c.restore();
}

// ------------------------------------------------------------------ lote de exposição (topo da página)
export type Exposto = { slug: string; x: number; larg: number; alto: number };
/** Quais itens cabem na largura e onde (em px), todos na MESMA escala do mapa. */
export function arrumarLote(W: number, H: number, slugs: string[]): { esc: number; itens: Exposto[] } {
  const esc = Math.min((H * 0.8 - 190) / 37, W / 92, 9), ordem = ['outdoor', 'foguete', 'capsula-habitacional', 'comercio', 'rover', 'monumento', 'bandeira', 'pet'];
  const disp = ordem.map((k) => slugs.find((s) => s.includes(k))).filter((s): s is string => !!s);
  const prioridade = ['capsula-habitacional', 'foguete', 'rover', 'outdoor', 'comercio', 'monumento', 'bandeira', 'pet'];
  const larg = (s: string) => { const p = PECAS[tipoDaCena(s)]; return p.x1 - p.x0; };
  let soma = 0; const dentro = new Set<string>();
  for (const k of prioridade) { const s = disp.find((q) => q.includes(k)); if (s && (soma + larg(s) + 4) * esc <= W - 24) { soma += larg(s) + 4; dentro.add(s); } }
  const lista = disp.filter((s) => dentro.has(s)), vao = Math.min(16, (W / esc - lista.reduce((a, s) => a + larg(s), 0)) / (lista.length + 1));
  let x = (W / esc - lista.reduce((a, s) => a + larg(s), 0) - vao * (lista.length - 1)) / 2;
  return { esc, itens: lista.map((slug) => { const l = larg(slug), it = { slug, x: x * esc, larg: l * esc, alto: PECAS[tipoDaCena(slug)].alto * esc }; x += l + vao; return it; }) };
}
export function cenaExposicao(c: Ctx, W: number, H: number, t: number, itens: Exposto[], esc: number, aceso: string | null) {
  const y = H * 0.8;
  const hz = y - H * 0.16;
  let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#101114'); g.addColorStop(0.5, '#2a1715'); g.addColorStop(0.85, '#8a3f22'); g.addColorStop(1, '#d9824a'); c.fillStyle = g; c.fillRect(0, 0, W, hz + 1);
  for (let i = 0; i < 90; i++) { c.globalAlpha = (0.2 + rnd(i) * 0.5) * (0.7 + 0.3 * Math.sin(t * 1.4 + i)); c.fillStyle = '#ffeeda'; c.fillRect(rnd(i + 50) * W, rnd(i + 90) * hz * 0.5, 1.3, 1.3); } c.globalAlpha = 1;
  luzDe(c, W * 0.62, hz, H * 0.8, 'rgba(255,196,130,0.55)');
  const mesa = (cor: string, alt: number, des: number) => { c.fillStyle = cor; c.beginPath(); c.moveTo(0, hz + 2); for (const [a, b] of [[0, 0.75], [0.07, 0.78], [0.09, 0.4], [0.2, 0.38], [0.22, 0.14], [0.45, 0.12], [0.47, 0.06], [0.7, 0.06], [0.72, 0.3], [0.8, 0.32], [0.82, 1], [0.9, 1.02], [0.92, 0.5], [1, 0.46]] as [number, number][]) c.lineTo(((a + des) % 1.0001) * W, hz - b * alt); c.lineTo(W, hz + 2); c.closePath(); c.fill(); };
  mesa('#9a4d2c', H * 0.24, 0); c.fillStyle = 'rgba(255,170,110,0.18)'; c.fillRect(0, hz - H * 0.07, W, H * 0.08);
  g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#c2673d'); g.addColorStop(0.45, '#8a4226'); g.addColorStop(1, '#101114'); c.fillStyle = g; c.fillRect(0, hz, W, H - hz);
  for (let i = 0; i < Math.ceil(W / 130); i++) {   // a vila ao fundo, na névoa
    c.save(); c.globalAlpha = 0.5; c.translate((i + 0.2 + rnd(i + 3) * 0.5) * 130, hz + 4 + (i % 2) * 6); c.scale(1.9, 1.9); habitacaoNova(c, -8, -17, ['#e04f5f', '#3f8efc', '#2bb673', '#f4b400'][i % 4], true, 4, t); c.restore();
  }
  g = c.createLinearGradient(0, hz - 40, 0, hz + 26); g.addColorStop(0, 'rgba(217,130,74,0)'); g.addColorStop(0.7, 'rgba(217,130,74,0.5)'); g.addColorStop(1, 'rgba(194,103,61,0)'); c.fillStyle = g; c.fillRect(0, hz - 40, W, 66);
  for (let i = 0; i < 70; i++) { const f = rnd(i + 7), r = (2 + rnd(i + 31) * 8) * (0.4 + f); c.fillStyle = i % 3 ? 'rgba(30,10,5,0.17)' : 'rgba(255,200,160,0.12)'; c.beginPath(); c.ellipse(rnd(i + 63) * W, hz + 5 + f * f * H * 0.24, r * 2.6, r * 0.6, 0, 0, 7); c.fill(); }
  modoLonge(9);
  for (const it of itens) {
    const p = PECAS[tipoDaCena(it.slug)], x = it.x - p.x0 * esc, foco = aceso === it.slug;
    if (foco) { luzDe(c, it.x + it.larg / 2, y - it.alto * 0.45, Math.max(it.larg, it.alto) * 0.85, 'rgba(255,214,160,0.5)'); }
    c.save(); c.translate(x, y); c.scale(esc, esc); p.desenha(c, t, it.slug.includes('outdoor') ? { texto: 'LOJA DA COLÔNIA' } : {}); c.restore();
  }
  // colonos passeando pela vitrine
  c.save(); c.translate(0, y + H * 0.085); c.scale(esc, esc);
  const L = W / esc; [0, 1, 2].slice(0, W > 700 ? 3 : 1).forEach((i) => { const v = 2.6 + i * 0.5, ida = i !== 1, px = ((t * v + i * L * 0.37) % (L + 30)) - 15; astronautaNovo(c, ida ? px : L - px, i * 0.8, ida ? 'l' : 'o', 'anda', t * 6 + i, { acento: ['#f06a2c', '#00b8a9', '#f4b400'][i], acento2: ['#2a5f9e', '#3a3f4b', '#9b59b6'][i] }, true, t); });
  c.restore();
}
