'use client';

import { useEffect, useRef } from 'react';
import { astronautaNovo, habitacaoNova, modoLonge, roverNovo } from '@/lib/arte-nova';
import { coresDoSeed } from './ColonoNovo';
import { ESC_MAPA, pecasDaCapa, rnd } from './capa-pecas';

/**
 * Cena da página inicial: o visitante está numa crista, ao lado de um colono de costas ("você"), olhando a colônia no
 * vale ao pôr do sol. O sol fica atrás do Módulo de Comando (sempre no meio, dono 13/12) e ilumina tudo: bordas
 * claras, sombras compridas na direção de quem olha e névoa que clareia o que está longe.
 *
 * Profundidade em camadas (do fundo para a frente): céu, sol, chapadas distantes, chapadas próximas, vale com a colônia,
 * crista. As que não mudam são pintadas UMA vez em canvas guardados e só deslizam com o mouse e a rolagem; por quadro
 * só se desenha o que se mexe. Para quando sai da tela; com "reduzir movimento" fica uma imagem parada.
 *
 * A cena se encaixa no texto: a colônia ocupa o vão entre [data-cena=topo] e [data-cena=texto], em qualquer tela.
 */
type Ctx = CanvasRenderingContext2D;
type Camada = { cv: HTMLCanvasElement; c: Ctx; x0: number; y0: number; w: number; h: number };   // recorte da cena que a camada ocupa
const SOBRA = 44;          // quanto cada camada passa da tela (para deslizar sem mostrar a borda)
const CENTRO = 10;         // prioridade do Comando: nunca sai da fileira
const TROCA = 3.6;         // segundos com cada traje no colono da frente

const limita = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const degrau = (a: number, b: number, v: number) => { const k = limita((v - a) / (b - a)); return k * k * (3 - 2 * k); };
function ruido(x: number, s: number) { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return rnd(i + s * 57.3) * (1 - k) + rnd(i + 1 + s * 57.3) * k; }

export default function CapaAnimada() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const tela = ref.current!, x = tela.getContext('2d')!, secao = tela.parentElement!;
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const toque = window.matchMedia('(pointer: coarse)').matches;
    let W = 0, H = 0, dpr = 1, raf = 0, visivel = true, s = 0, ultimo = 0;
    let yTitulo = 0, yHor = 0, yBase = 0, u = 4, yCrista = 0, altoColono = 110, xColono = 0, xRover = -1;
    let ceu: Camada, longe: Camada, perto: Camada, vale: Camada, crista: Camada, vivo: Camada, frente: Camada;
    let predios: { fn: (p: ReturnType<typeof pecasDaCapa>, o: number) => void; x: number; y: number; e: number; w: number; alto: number }[] = [];
    const alvo = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
    let acenaAte = 0;

    const gente = Array.from({ length: 11 }, (_, i) => ({
      x: 0.06 + rnd(i + 1) * 0.88, z: 0.12 + rnd(i + 9) * 0.6, v: (0.0035 + rnd(i + 4) * 0.005) * (rnd(i + 7) > 0.5 ? 1 : -1), pausa: 0,
      cores: { ...coresDoSeed(1 + Math.floor(rnd(i + 21) * 9000)), cabeca: undefined }, f: rnd(i + 3) * 9,
    })).sort((a, b) => a.z - b.z);
    const trajes = Array.from({ length: 8 }, (_, i) => ({ ...coresDoSeed(1 + Math.floor(rnd(i * 3.7 + 40) * 9000)), cabeca: undefined }));

    const camada = (y0 = -8, y1 = H + 2, x0 = -SOBRA, x1 = W + SOBRA): Camada => {
      const cv = document.createElement('canvas'), w = x1 - x0, h = y1 - y0; cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
      const c = cv.getContext('2d')!; c.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr); return { cv, c, x0, y0, w, h };
    };
    const linear = (c: Ctx, y0: number, y1: number, ...p: [number, string][]) => { const g = c.createLinearGradient(0, y0, 0, y1); p.forEach(([k, cor]) => g.addColorStop(k, cor)); return g; };
    const radial = (c: Ctx, a: number, b: number, r: number, ...p: [number, string][]) => { const g = c.createRadialGradient(a, b, 0, a, b, r); p.forEach(([k, cor]) => g.addColorStop(k, cor)); return g; };
    const tudo = (c: Ctx, cor: string | CanvasGradient) => { c.fillStyle = cor; c.fillRect(-SOBRA, -8, W + SOBRA * 2, H + 10); };
    const alturaCrista = (a: number) => {   // a crista sobe nos lados e abre no meio, emoldurando o vale
      const d = Math.abs(a / W - 0.5) * 2, sobe = Math.min(H * 0.075, 64) * degrau(0.5, 1.02, d);
      return yCrista - sobe - (ruido(a / 46, 8) - 0.5) * 9 - (ruido(a / 13, 9) - 0.5) * 3;
    };

    /** Chapadas marcianas: topo plano, paredão com estrias e a luz do sol (no centro) pegando nas bordas. */
    const chapadas = (sem: number, yb: number, alto: number, n: number, topo: string, pe: string, luz: number) => {
      // cada chapada: topo plano, paredão quase reto e a saia de pedras na base; mais altas nos lados, baixas atrás do título
      const livre = yb - yTitulo - 12, mesas = Array.from({ length: n }, (_, i) => {
        const cx = W * ((i + 0.2 + rnd(i * 3.1 + sem) * 0.6) / n), d = Math.abs(cx / W - 0.5) * 2;
        const larga = (W / n) * (0.24 + rnd(i * 1.7 + sem) * 0.42);
        const borda = Math.abs((Math.abs(cx - W / 2) - larga) / W) * 2;   // o lado mais perto do centro manda na altura
        const a = alto * (0.34 + 0.66 * degrau(0.2, 1, d)) * (0.66 + rnd(i * 5.9 + sem) * 0.4);
        return { cx, larga, a: borda < 0.68 ? Math.min(a, livre * (0.5 + 0.5 * degrau(0, 0.6, d))) : a };
      });
      const l = camada(yb - alto * 1.12, yb + 12), c = l.c, h = (a: number) => {
        let m = alto * 0.07 * ruido(a / 60, sem + 1);
        for (const q of mesas) {
          const f = Math.abs(a - q.cx) - q.larga + (ruido(a / 17, sem + 7) - 0.5) * 9, par = q.a * 0.13;
          m = Math.max(m, f < 0 ? q.a : f < par ? q.a * (1 - 0.52 * (f / par)) : q.a * 0.48 * Math.pow(Math.max(0, 1 - (f - par) / (q.a * 1.25)), 1.5));
        }
        return m + (ruido(a / 8, sem + 5) - 0.5) * Math.min(5, alto * 0.025);
      };
      const borda = () => { for (let a = -SOBRA; a <= W + SOBRA; a += 2) c.lineTo(a, yb - h(a)); };
      c.beginPath(); c.moveTo(-SOBRA, H); borda(); c.lineTo(W + SOBRA, H); c.closePath();
      c.fillStyle = linear(c, yb - alto, yb, [0, topo], [1, pe]); c.fill();
      c.save(); c.clip();
      for (let i = 0; i < 7; i++) {   // camadas de rocha
        const yy = yb - alto * (0.12 + i * 0.13); c.strokeStyle = i % 2 ? 'rgba(255,205,160,0.07)' : 'rgba(25,6,2,0.13)'; c.lineWidth = alto * (0.012 + rnd(i + sem) * 0.02);
        c.beginPath(); for (let a = -SOBRA; a <= W + SOBRA; a += 14) c.lineTo(a, yy + (ruido(a / 90, i + sem) - 0.5) * alto * 0.05); c.stroke();
      }
      for (let i = 0; i < W / 7; i++) {   // sulcos de erosão descendo do topo
        const a = -SOBRA + rnd(i * 1.7 + sem) * (W + SOBRA * 2), y0 = yb - h(a), q = alto * (0.1 + rnd(i + sem * 2) * 0.35);
        c.fillStyle = linear(c, y0, y0 + q, [0, 'rgba(20,5,2,0.28)'], [1, 'rgba(20,5,2,0)']); c.fillRect(a, y0, 1 + rnd(i) * 3, q);
      }
      c.restore();
      c.globalCompositeOperation = 'source-atop';
      tudo(c, radial(c, W / 2, yHor, Math.max(W * 0.5, 380), [0, `rgba(255,186,120,${luz})`], [0.45, `rgba(240,120,60,${luz * 0.4})`], [1, 'rgba(240,120,60,0)']));
      c.globalCompositeOperation = 'source-over';
      const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(255,170,110,0.12)'); g.addColorStop(0.5, 'rgba(255,214,168,0.75)'); g.addColorStop(1, 'rgba(255,170,110,0.12)');
      c.strokeStyle = g; c.lineWidth = 1.1; c.beginPath(); borda(); c.stroke();
      return l;
    };

    const contraluz = (c: Ctx, pe: number) => {   // primeiro plano: escuro embaixo, quente do lado do sol
      c.globalCompositeOperation = 'source-atop'; tudo(c, linear(c, pe - altoColono - 8, pe, [0, 'rgba(60,20,12,0.1)'], [0.55, 'rgba(30,10,8,0.4)'], [1, 'rgba(18,10,9,0.72)'])); c.globalCompositeOperation = 'source-over';
    };

    const pintarCamadas = () => {
      // ---- céu: preto espacial que vira poeira iluminada no horizonte
      ceu = camada(-8, yHor + 10); let c = ceu.c;
      tudo(c, linear(c, 0, yHor, [0, '#07080c'], [0.3, '#120d10'], [0.52, '#2c1413'], [0.72, '#6a2a18'], [0.88, '#b9562b'], [1, '#e79a5f']));
      for (let i = 0; i < W * 0.22; i++) { const yy = Math.pow(rnd(i * 7.7), 1.4) * yHor * 0.72; c.fillStyle = `rgba(238,226,214,${(0.12 + rnd(i) * 0.5) * (1 - yy / (yHor * 0.8))})`; c.beginPath(); c.arc(rnd(i * 3.1) * W, yy, 0.35 + rnd(i * 1.9) * 0.65, 0, 7); c.fill(); }
      // Fobos e a Terra (um ponto azul ao longe)
      const r = Math.max(5, Math.min(W, H) * 0.013), fx = W * 0.13, fy = Math.max(96, H * 0.17);
      c.fillStyle = radial(c, fx + r * 0.5, fy + r * 0.5, r * 1.9, [0, '#d2b69d'], [0.5, '#80624f'], [1, '#33241f']); c.beginPath(); c.ellipse(fx, fy, r * 1.2, r * 0.95, 0.4, 0, 7); c.fill();
      const tx = W * 0.865, ty = Math.max(104, H * 0.2);
      c.fillStyle = radial(c, tx, ty, 16, [0, 'rgba(130,190,255,0.5)'], [1, 'rgba(130,190,255,0)']); c.fillRect(tx - 16, ty - 16, 32, 32);
      c.fillStyle = '#cfe4ff'; c.beginPath(); c.arc(tx, ty, 1.9, 0, 7); c.fill();
      // faixas finas de poeira alta
      for (let i = 0; i < 9; i++) {
        const yy = yHor * (0.6 + i * 0.042), w = W * (0.25 + rnd(i + 2) * 0.4), a = rnd(i + 30) * W;
        c.save(); c.translate(a, yy); c.scale(1, 0.02 + rnd(i) * 0.016); c.fillStyle = radial(c, 0, 0, w, [0, 'rgba(255,178,120,0.2)'], [1, 'rgba(255,178,120,0)']); c.fillRect(-w, -w, w * 2, w * 2); c.restore();
      }
      // pôr do sol de Marte: sol pequeno, com o halo frio que a poeira fina espalha de verdade
      const sx = W / 2, sy = yHor - (yBase - yHor) * 0.2 - u * 13, R = Math.max(W * 0.34, 300);
      c.fillStyle = radial(c, sx, sy, R, [0, 'rgba(255,226,190,0.75)'], [0.18, 'rgba(255,178,112,0.42)'], [0.5, 'rgba(240,110,50,0.14)'], [1, 'rgba(240,110,50,0)']); c.fillRect(sx - R, sy - R, R * 2, R * 2);
      c.fillStyle = radial(c, sx, sy, u * 19, [0, 'rgba(226,246,248,0.95)'], [0.35, 'rgba(176,222,226,0.4)'], [1, 'rgba(150,210,220,0)']); c.fillRect(sx - u * 19, sy - u * 19, u * 38, u * 38);
      c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(sx, sy, u * 4.6, 0, 7); c.fill();

      const teto = Math.min(yHor * 0.62, H * 0.36);
      longe = chapadas(3.2, yHor + 2, teto * 0.8, W < 700 ? 5 : 9, '#9a4c2c', '#d98a56', 0.5);
      perto = chapadas(11.4, yHor + 6, teto, W < 700 ? 3 : 6, '#4d1f14', '#97482a', 0.36);

      // ---- o vale: névoa no horizonte, chão em perspectiva, estrada até o Comando e as sombras compridas
      vale = camada(yHor - u * 12, yCrista + 80); c = vale.c; const fundo = H - yHor;
      c.fillStyle = linear(c, yHor - u * 12, yHor + 2, [0, 'rgba(240,160,100,0)'], [1, 'rgba(246,172,112,0.62)']); c.fillRect(-SOBRA, yHor - u * 12, W + SOBRA * 2, u * 12 + 2);
      c.fillStyle = linear(c, yHor, H, [0, '#dd8c57'], [0.1, '#b9603a'], [0.35, '#8a3e24'], [0.7, '#4b2016'], [1, '#2a140f']); c.fillRect(-SOBRA, yHor, W + SOBRA * 2, fundo);
      c.save(); c.translate(W / 2, yHor); c.scale(1, 0.3); c.fillStyle = radial(c, 0, 0, W * 0.36, [0, 'rgba(255,206,150,0.55)'], [1, 'rgba(255,170,110,0)']); c.fillRect(-W, 0, W * 2, fundo * 4); c.restore();
      for (let i = 0; i < W * 0.55; i++) {   // ondulações: pequenas no horizonte, largas perto
        const k = Math.pow(rnd(i * 4.1), 1.7), yy = yHor + 4 + k * fundo * 0.9, w = 3 + k * 60 * (0.4 + rnd(i * 2.3));
        c.fillStyle = rnd(i * 5.3) > 0.45 ? `rgba(50,14,6,${0.1 + k * 0.14})` : 'rgba(255,186,132,0.1)';
        c.beginPath(); c.ellipse(rnd(i * 2.9) * W * 1.1 - W * 0.05, yy, w, 0.5 + k * 3, 0, 0, 7); c.fill();
      }
      for (const [a, k, r0] of [[0.1, 0.3, 30], [0.83, 0.4, 42], [0.3, 0.62, 50]]) {   // crateras
        const cx = W * a, cy = yBase + (yCrista - yBase) * k, rr = r0 * u / 6;
        c.fillStyle = 'rgba(40,10,4,0.6)'; c.beginPath(); c.ellipse(cx, cy, rr, rr * 0.2, 0, 0, 7); c.fill();
        c.strokeStyle = 'rgba(255,186,130,0.5)'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, cy, rr, rr * 0.2, 0, 0.15, Math.PI - 0.15); c.stroke();
      }
      const yf = H, lg = Math.min(W * 0.2, u * 34);   // estrada: abre na direção de quem olha, com uma curva leve
      const est = (f: number, lado: number) => { const k = Math.pow(f, 1.5); return W / 2 + Math.sin(f * 2.6) * u * 5 * f + lado * (u * 2.2 + lg * k); };
      c.beginPath(); for (let f = 0; f <= 1.001; f += 0.05) c.lineTo(est(f, -1), yBase + (yf - yBase) * f); for (let f = 1; f >= -0.001; f -= 0.05) c.lineTo(est(f, 1), yBase + (yf - yBase) * f); c.closePath();
      c.fillStyle = linear(c, yBase, yCrista + 30, [0, 'rgba(236,178,130,0.75)'], [0.5, 'rgba(190,120,82,0.5)'], [1, 'rgba(120,66,44,0.35)']); c.fill();
      for (let i = 0; i < 9; i++) {   // faixa tracejada e balizas de luz nas margens
        const f = Math.pow((i + 0.6) / 9, 1.6), f2 = f + 0.012 + f * 0.05, y1 = yBase + (yf - yBase) * f, y2 = yBase + (yf - yBase) * f2, lw = 0.5 + f * 5;
        c.fillStyle = 'rgba(255,206,120,0.6)'; c.beginPath(); c.moveTo(est(f, 0) - lw / 2, y1); c.lineTo(est(f, 0) + lw / 2, y1); c.lineTo(est(f2, 0) + lw * 0.6, y2); c.lineTo(est(f2, 0) - lw * 0.6, y2); c.closePath(); c.fill();
        for (const l of [-1, 1]) { const px = est(f, l * 1.1), hh = 3 + f * 34, rr = 3 + f * 26; c.fillStyle = '#2a1712'; c.fillRect(px - 0.5 - f, y1 - hh, 1 + f * 2, hh); c.fillStyle = radial(c, px, y1 - hh, rr, [0, 'rgba(255,224,160,0.95)'], [0.18, 'rgba(255,190,100,0.5)'], [1, 'rgba(255,170,80,0)']); c.fillRect(px - rr, y1 - hh - rr, rr * 2, rr * 2); }
      }

      // a segunda fileira da colônia, mais longe: os outros prédios do mapa e as casas, já cobertos pela névoa
      const fim = camada(yHor - u * 60, yCrista + 80), f = fim.c, uf = u * 0.6, yf2 = yHor + (yBase - yHor) * 0.42, p = pecasDaCapa(f, 0, 0, uf * dpr, true);
      const poe = (fn: (o: number) => void, a: number) => { f.save(); f.translate(W / 2 + a * u, yf2); f.scale(uf, uf); fn(0); f.restore(); };
      const casa = (a: number, cor: string) => { f.save(); f.translate(W / 2 + a * u, yf2); f.scale(uf, uf); habitacaoNova(f, 0, -15, cor, true, 4, 0); f.restore(); };
      ['#3f8efc', '#f2c230', '#4ed37a', '#e04f5f', '#9b59b6', '#f06a2c', '#3fd0c9'].forEach((cor, i) => { casa(-186 + i * 13, cor); casa(104 + i * 13 + (i > 3 ? 46 : 0), cor); });
      poe(p.doMapa('oxigenio', 3, 3), -70); poe(p.doMapa('gelo', 4, 3), -37); poe(p.doMapa('antena', 3, 4), 24); poe(p.doMapa('cantina', 4, 3), 52); poe(p.doMapa('abrigo', 4, 3), 156);
      f.globalCompositeOperation = 'source-atop'; tudo(f, 'rgba(206,112,66,0.5)'); tudo(f, linear(f, yf2 - uf * 30, yf2, [0, 'rgba(255,190,130,0.12)'], [1, 'rgba(160,70,38,0.5)']));
      c.drawImage(fim.cv, fim.x0, fim.y0, fim.w, fim.h);

      for (const q of predios) {   // sombras na direção de quem olha (o sol está atrás)
        const cx = q.x + q.w / 2, abre = (cx - W / 2) * 0.22, hs = q.alto * 1.15;
        c.fillStyle = linear(c, q.y - 1, q.y + hs, [0, 'rgba(28,7,4,0.62)'], [0.4, 'rgba(28,7,4,0.3)'], [1, 'rgba(28,7,4,0)']);
        c.beginPath(); c.moveTo(q.x, q.y - 1); c.lineTo(q.x + q.w, q.y - 1); c.lineTo(q.x + q.w * 1.12 + abre, q.y + hs); c.lineTo(q.x - q.w * 0.12 + abre, q.y + hs); c.closePath(); c.fill();
      }

      // ---- a crista onde o visitante está (o texto fica sobre ela e ela se desfaz no fundo da página)
      crista = camada(yCrista - 120 - altoColono); c = crista.c;
      const linhaC = () => { for (let a = -SOBRA; a <= W + SOBRA; a += 3) c.lineTo(a, alturaCrista(a)); };
      c.fillStyle = linear(c, yCrista - 70, yCrista + 4, [0, 'rgba(18,10,9,0)'], [1, 'rgba(18,10,9,0.6)']); c.fillRect(-SOBRA, yCrista - 70, W + SOBRA * 2, 76);
      c.beginPath(); c.moveTo(-SOBRA, H + 2); linhaC(); c.lineTo(W + SOBRA, H + 2); c.closePath();
      c.fillStyle = linear(c, yCrista - 100, H, [0, '#3a1a10'], [0.3, '#1f120f'], [0.7, '#15110f'], [1, '#101114']); c.fill();
      c.save(); c.clip();
      for (let i = 0; i < W / 9; i++) {   // pedras e cascalho com um fio de luz em cima
        const a = rnd(i * 3.3) * W, yy = alturaCrista(a) + 4 + Math.pow(rnd(i * 1.1), 2) * 130, r1 = 1 + rnd(i * 9.1) * 6;
        c.fillStyle = 'rgba(8,5,5,0.6)'; c.beginPath(); c.ellipse(a, yy, r1 * 1.4, r1 * 0.6, 0, 0, 7); c.fill();
        c.strokeStyle = 'rgba(232,137,74,0.2)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(a, yy, r1 * 1.4, r1 * 0.6, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      }
      c.restore();
      const gl = c.createLinearGradient(0, 0, W, 0); gl.addColorStop(0, 'rgba(240,130,70,0.35)'); gl.addColorStop(0.5, 'rgba(255,190,130,0.85)'); gl.addColorStop(1, 'rgba(240,130,70,0.35)');
      c.strokeStyle = gl; c.lineWidth = 1.4; c.beginPath(); linhaC(); c.stroke();
    };

    const medir = () => {
      const r = secao.getBoundingClientRect(); if (r.width < 10) return;
      // offsetTop e não getBoundingClientRect: a animação de entrada desloca o texto e enganaria a medida
      const meio = (sel: string, lado: 'top' | 'bottom', pad: number) => { const e = secao.querySelector<HTMLElement>(`[data-cena=${sel}]`); return e ? e.offsetTop + (lado === 'bottom' ? e.offsetHeight : 0) : pad; };
      W = r.width; H = r.height; dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_200_000 / (W * H))));
      tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
      const a = meio('topo', 'bottom', H * 0.3), b = meio('texto', 'top', H * 0.65), vao = Math.max(120, b - a);
      yTitulo = a; yCrista = b - 14; yBase = a + vao * 0.74; yHor = yBase - vao * 0.1;

      // fileira principal: o Comando no meio exato; em tela estreita sai primeiro o que é menos importante
      type Item = [number, (p: ReturnType<typeof pecasDaCapa>, o: number) => void, number, number];
      const todos: Item[] = [
        [40 * ESC_MAPA, (p, o) => p.doMapa('enfermaria')(o), 2, 24], [36, (p, o) => p.estufa(o), 9, 17], [40 * ESC_MAPA, (p, o) => p.doMapa('comando')(o), CENTRO, 32], [34, (p, o) => p.oficina(o), 9, 21],
        [14, (p, o) => p.capsula(o, '#3f8efc', true), 4, 15], [20, (p, o) => p.foguete(o + 10), 5, 28],
      ];
      const esp = 8, ate = (l: Item[]) => { const i = l.findIndex((t) => t[2] === CENTRO); return l.slice(0, i).reduce((q, t) => q + t[0] + esp, 0) + l[i][0] / 2; };
      const larg = (l: Item[]) => { const t = l.reduce((q, i) => q + i[0], 0) + esp * (l.length - 1), e = ate(l); return 2 * Math.max(e, t - e) * 1.08; };
      const larga = W > 700 ? 0.79 : 0.95;   // em tela larga sobra lugar dos lados para o colono e o rover da frente
      const porAltura = (yBase - a - 10) / 41; let lista = todos;
      for (const corte of [4, 2, 5]) { if ((W * larga) / larg(lista) >= Math.min(porAltura, 3.1)) break; lista = lista.filter((t) => t[2] !== corte); }
      u = Math.min(porAltura, (W * larga) / larg(lista), 7.5);
      const ini = ate(lista); let o = 0;
      predios = lista.map(([w, fn, , alto]) => {   // um arco: as pontas ficam um pouco mais perto de quem olha
        const d = (o + w / 2 - ini) / (larg(lista) / 2), e = u * (1 + 0.1 * d * d), px = W / 2 + (o + w / 2 - ini) * u * 1.04 - (w * e) / 2; o += w + esp;
        return { fn, x: px, y: yBase + vao * 0.05 * d * d, e, w: w * e, alto: alto * e };
      });

      altoColono = limita(Math.min(vao * 0.5, W > 700 ? W * 0.115 : 999), 84, 176); xColono = W > 700 ? W * 0.5 - Math.min(W * 0.435, 760) : W * 0.12; xRover = W > 700 ? W * 0.5 + Math.min(W * 0.435, 760) : -1;
      pintarCamadas();
      vivo = camada(yBase - u * 50, yCrista + 80);
      const cima = alturaCrista(xColono) - altoColono * 1.1, pe = alturaCrista(xColono) + altoColono * 0.25;
      frente = camada(cima, pe, xColono - altoColono * 0.5, xColono + altoColono * 0.5);
      if (xRover > 0) {   // o rover fica parado: entra direto na crista
        const l = camada(cima - altoColono * 0.4, pe), q = l.c, er = altoColono / 27; q.save(); q.translate(xRover, alturaCrista(xRover) + altoColono * 0.12); q.scale(er, er); roverNovo(q, 0, 0, -1, 0, false, '#f06a2c'); q.restore();
        contraluz(q, pe); crista.c.drawImage(l.cv, l.x0, l.y0, l.w, l.h);
      }
      desenhar();
    };

    const solta = (l: Camada, fx: number, fy: number) => x.drawImage(l.cv, l.x0 + pos.x * fx, l.y0 + fy, l.w, l.h);
    const limpa = (l: Camada) => { l.c.save(); l.c.setTransform(1, 0, 0, 1, 0, 0); l.c.globalCompositeOperation = 'source-over'; l.c.clearRect(0, 0, l.cv.width, l.cv.height); l.c.restore(); };

    const desenhar = (dt = 0) => {
      const rol = limita(window.scrollY, 0, H), r1 = parado ? 0 : rol;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.imageSmoothingEnabled = true;
      solta(ceu, -3, r1 * 0.3 - pos.y * 2);
      for (let i = 0; i < 26; i++) {   // algumas estrelas piscam
        const b = 0.5 + 0.5 * Math.sin(s * (0.8 + rnd(i) * 1.4) + i * 2); x.fillStyle = `rgba(255,244,230,${0.15 + 0.7 * b})`;
        x.beginPath(); x.arc(rnd(i * 13.1) * W - pos.x * 3, rnd(i * 5.9) * yHor * 0.42 + r1 * 0.3, 0.7 + rnd(i * 2) * 0.7, 0, 7); x.fill();
      }
      const risco = s % 11;   // estrela cadente de vez em quando
      if (risco > 4 && risco < 4.9) {
        const k = (risco - 4) / 0.9, n = Math.floor(s / 11), hx = W * (0.12 + rnd(n) * 0.5) + k * W * 0.16, hy = H * (0.06 + rnd(n + 5) * 0.1) + k * H * 0.09, al = Math.sin(k * Math.PI);
        const g = x.createLinearGradient(hx - 90, hy - 46, hx, hy); g.addColorStop(0, 'rgba(255,225,180,0)'); g.addColorStop(1, `rgba(255,246,228,${al})`);
        x.strokeStyle = g; x.lineWidth = 1.5; x.beginPath(); x.moveTo(hx - 90, hy - 46); x.lineTo(hx, hy); x.stroke();
      }
      solta(longe, -6, r1 * 0.22 - pos.y * 3);
      const desce = (s % 17) / 9;   // uma cápsula pousando ao longe
      if (desce < 1) {
        const k = 1 - Math.pow(1 - desce, 1.7), cx = W * 0.71 - k * W * 0.03 - pos.x * 7, cy = H * 0.1 + (yHor - H * 0.1) * k + r1 * 0.2, al = Math.min(1, desce * 8, (1 - desce) * 8);
        const g = x.createLinearGradient(0, cy - 74, 0, cy); g.addColorStop(0, 'rgba(255,200,140,0)'); g.addColorStop(1, `rgba(255,220,170,${0.5 * al})`);
        x.fillStyle = g; x.beginPath(); x.moveTo(cx + 5, cy - 74); x.lineTo(cx + 1.6, cy); x.lineTo(cx - 1.6, cy); x.closePath(); x.fill();
        x.fillStyle = `rgba(255,248,232,${al})`; x.beginPath(); x.arc(cx, cy, 2, 0, 7); x.fill();
      }
      solta(perto, -10, r1 * 0.17 - pos.y * 4);
      const fxV = -16, fyV = r1 * 0.1 - pos.y * 6;
      solta(vale, fxV, fyV);

      // ---- colônia viva: prédios e colonos no mesmo papel, depois a luz do pôr do sol por cima de tudo
      limpa(vivo); const c = vivo.c;
      for (const q of predios) { c.save(); c.translate(q.x, q.y); c.scale(q.e, q.e); q.fn(pecasDaCapa(c, s, 0, q.e * dpr, parado), 0); c.restore(); }
      for (const g of gente) {
        if (!parado && dt) {
          if (g.pausa > 0) g.pausa -= dt; else { g.x += g.v * dt * 2; if (rnd(g.x * 999 + s) > 0.997) g.pausa = 1.5; }
          if (g.x < 0.03 || g.x > 0.97) { g.v *= -1; g.x = limita(g.x, 0.03, 0.97); }
        }
        const anda = g.pausa <= 0 && !parado, y = yBase + (yCrista - yBase) * g.z + 4, e = u * (0.72 + g.z * 0.75);
        modoLonge(e * dpr * 2);
        c.fillStyle = 'rgba(28,7,4,0.32)'; c.beginPath(); c.ellipse(g.x * W, y + e * 4.2, e * 1.7, e * 4.6, 0, 0, 7); c.fill();
        c.save(); c.translate(g.x * W, y); c.scale(e, e); astronautaNovo(c, 0, 0, anda ? (g.v > 0 ? 'l' : 'o') : 's', anda ? 'anda' : 'parado', s * 6 + g.f, g.cores, true, s); c.restore();
      }
      c.globalCompositeOperation = 'source-atop';
      const yt = yBase - u * 42;
      c.fillStyle = linear(c, yt, yCrista, [0, 'rgba(255,190,130,0.1)'], [0.45, 'rgba(150,62,34,0.2)'], [0.75, 'rgba(80,26,14,0.34)'], [1, 'rgba(48,16,12,0.44)']); c.fillRect(-SOBRA, yt - 40, W + SOBRA * 2, H);
      c.globalCompositeOperation = 'source-over';
      solta(vivo, fxV, fyV);
      x.save(); x.globalCompositeOperation = 'lighter'; x.translate(pos.x * fxV, fyV);   // luz que sai das janelas e o clarão atrás do Comando
      const luz = (a: number, b: number, r: number, cor: string) => { x.fillStyle = radial(x, a, b, r, [0, cor], [1, 'rgba(0,0,0,0)']); x.fillRect(a - r, b - r, r * 2, r * 2); };
      for (const q of predios) luz(q.x + q.w / 2, q.y - q.e * 5, q.e * 13, 'rgba(255,170,80,0.2)');
      luz(W / 2, yBase - u * 20, u * 30, 'rgba(255,180,110,0.22)');
      x.restore();
      for (let i = 0; i < 20; i++) {   // poeira atravessando o vale
        const k = rnd(i + 2), a = ((rnd(i) * W * 1.2 + s * (9 + k * 30)) % (W * 1.2)) - W * 0.1, b = yHor - 8 + rnd(i + 5) * (yCrista - yHor) + Math.sin(s * 0.7 + i) * 4 + fyV;
        x.fillStyle = `rgba(255,208,160,${0.16 + k * 0.28})`; x.beginPath(); x.ellipse(a, b, 1 + k * 2, 0.6 + k * 0.5, 0, 0, 7); x.fill();
      }

      // ---- primeiro plano: a crista, o colono de costas e o rover
      solta(crista, -26, 0);
      limpa(frente); const f = frente.c, ek = altoColono / 11.4, yk = alturaCrista(xColono) + altoColono * 0.14;
      const vira = !parado && (performance.now() < acenaAte || s % 12 > 9.4);
      const traje = trajes[Math.floor(s / TROCA) % trajes.length];
      modoLonge(ek * dpr);
      f.save(); f.translate(xColono, yk); f.scale(ek, ek); astronautaNovo(f, 0, 0, vira ? 's' : 'n', vira ? 'ceu' : 'parado', 0, traje, true, s); f.restore();
      contraluz(f, yk + 8);
      solta(frente, -26, 0);
      // etiqueta "você", como a dos nomes no mapa
      const lx = xColono - pos.x * 26, ly = yk - altoColono - 23;
      x.font = `700 13px ${fonte}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(14,12,13,0.82)'; x.beginPath(); x.roundRect(lx - 29, ly - 11, 58, 22, 5); x.fill(); x.beginPath(); x.moveTo(lx - 5, ly + 10.5); x.lineTo(lx + 5, ly + 10.5); x.lineTo(lx, ly + 16); x.closePath(); x.fill();
      x.fillStyle = '#ffd9b0'; x.fillText('VOCÊ', lx, ly + 1);
    };

    const fonte = getComputedStyle(document.documentElement).getPropertyValue('--font-pixel').trim() || 'system-ui';
    const quadro = (agora: number) => {
      raf = requestAnimationFrame(quadro);
      const passou = Math.max(0, (agora - ultimo) / 1000); if (toque && passou < 0.03) return;   // celular: ~30 quadros por segundo
      ultimo = agora; const dt = Math.min(0.05, passou); s += dt;
      pos.x += (alvo.x - pos.x) * Math.min(1, dt * 3.5); pos.y += (alvo.y - pos.y) * Math.min(1, dt * 3.5);
      desenhar(dt);
    };
    const ligar = () => { cancelAnimationFrame(raf); if (!parado && visivel && W) { ultimo = performance.now(); raf = requestAnimationFrame(quadro); } };

    medir();
    let espera = 0, tam = '';
    const ro = new ResizeObserver(() => {   // refaz as camadas só quando o tamanho muda de verdade
      const r = secao.getBoundingClientRect(), t = secao.querySelector<HTMLElement>('[data-cena=texto]')?.offsetTop ?? 0, n = `${Math.round(r.width)}x${Math.round(r.height)}:${t}`;
      if (n === tam) return; tam = n; clearTimeout(espera); espera = window.setTimeout(medir, 80);
    });
    ro.observe(secao); secao.querySelectorAll('[data-cena]').forEach((e) => ro.observe(e));
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; ligar(); }); io.observe(tela);
    const mouse = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; alvo.x = (e.clientX / window.innerWidth - 0.5) * 2; alvo.y = (e.clientY / window.innerHeight - 0.5) * 2; };
    const acena = () => { acenaAte = performance.now() + 2600; };
    const botoes = secao.querySelectorAll('[data-acena]');
    if (!parado) { window.addEventListener('pointermove', mouse, { passive: true }); botoes.forEach((b) => { b.addEventListener('pointerenter', acena); b.addEventListener('focus', acena); }); }
    return () => {
      cancelAnimationFrame(raf); clearTimeout(espera); ro.disconnect(); io.disconnect(); window.removeEventListener('pointermove', mouse);
      botoes.forEach((b) => { b.removeEventListener('pointerenter', acena); b.removeEventListener('focus', acena); });
    };
  }, []);
  return <canvas ref={ref} className="cena-marte" aria-hidden="true" />;
}
