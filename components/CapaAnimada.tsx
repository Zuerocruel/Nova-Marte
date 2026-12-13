'use client';

import { useEffect, useRef } from 'react';
import { astronautaNovo, modoLonge } from '@/lib/arte-nova';
import { coresDoSeed } from './ColonoNovo';

/**
 * Capa animada da página inicial: A MESMA CENA da capa antiga em pixel art (dono 13/12: "igual a quando era só pixel
 * art, com o toque gráfico novo"), redesenhada com formas suaves, degradês e brilho:
 * céu noturno roxo, estrelas piscando e uma estrela cadente, a Terra e Fobos, dois morros, chão com crateras,
 * antena com luz piscando e, vista de lado, a estufa, duas cápsulas, o Módulo de Comando, a oficina de robôs aberta, a enfermaria, o foguete
 * e colonos andando (o astronauta do mapa, nas cores do cadastro). Com "reduzir movimento" fica parada.
 * Desenha numa grade de 150 de altura (a mesma da capa antiga) ampliada para a tela.
 */
const GH = 150;
function rnd(s: number) { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export default function CapaAnimada({ colonos = 12 }: { colonos?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!;
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, W = 300, S = 1, dpr = 1;
    const n = Math.max(6, Math.min(12, colonos));
    const gente = Array.from({ length: n }, (_, i) => ({
      x: rnd(i + 1), y: 0.82 + rnd(i + 9) * 0.15, v: (0.004 + rnd(i + 4) * 0.008) * (rnd(i + 7) > 0.5 ? 1 : -1), pausa: 0,
      cores: { ...coresDoSeed(1 + Math.floor(rnd(i + 21) * 9000)), cabeca: undefined }, f: rnd(i + 3) * 9,
    }));
    const medir = () => {
      const r = c.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      S = Math.max(1, r.height) / GH; W = Math.max(60, r.width / S);
      c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    };
    medir();
    const ro = new ResizeObserver(medir); ro.observe(c);
    const chao = Math.round(GH * 0.71);
    const circ = (a: number, b: number, r: number, cor: string | CanvasGradient) => { x.fillStyle = cor; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    const caixa = (a: number, b: number, w: number, h: number, r: number, cor: string | CanvasGradient) => { x.fillStyle = cor; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
    const vert = (y0: number, y1: number, ...cores: string[]) => { const g = x.createLinearGradient(0, y0, 0, y1); cores.forEach((cc, i) => g.addColorStop(i / (cores.length - 1), cc)); return g; };
    const brilho = (a: number, b: number, r: number, cor: string, al: number) => {
      const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = al; circ(a, b, r, g); x.globalAlpha = 1;
    };

    let ultimo = performance.now(), s = 0, escalaColono = 1.3;
    const quadro = (agora: number) => {
      const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora; if (!parado) s += dt;
      x.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); x.imageSmoothingEnabled = true;
      // céu noturno (as mesmas cores das faixas antigas, agora em degradê)
      x.fillStyle = vert(0, chao, '#0b0918', '#181232', '#2d1b4a', '#55264f', '#73304a'); x.fillRect(0, 0, W, chao + 1);
      // estrelas piscando
      for (let i = 0; i < W * 0.35; i++) {
        const sx = rnd(i * 3.1) * W, sy = rnd(i * 7.7) * chao * 0.7, b = 0.5 + 0.5 * Math.sin(s * (1 + rnd(i) * 2) + i);
        circ(sx, sy, 0.25 + rnd(i * 1.7) * 0.35, `rgba(${b > 0.8 ? '255,255,255' : '201,194,238'},${0.35 + 0.6 * b})`);
      }
      // estrela cadente de vez em quando (com rastro dourado)
      const ciclo = s % 6;
      if (ciclo < 0.9) {
        const k = ciclo / 0.9, hx = W * (0.2 + k * 0.4), hy = 8 + k * 22, al = Math.sin(k * Math.PI);
        const g = x.createLinearGradient(hx - 18, hy - 9, hx, hy); g.addColorStop(0, 'rgba(255,233,168,0)'); g.addColorStop(1, `rgba(255,250,230,${al})`);
        x.strokeStyle = g; x.lineWidth = 0.7; x.lineCap = 'round'; x.beginPath(); x.moveTo(hx - 18, hy - 9); x.lineTo(hx, hy); x.stroke();
        brilho(hx, hy, 2.5, '#ffffff', al);
      }
      // a Terra ao longe e Fobos
      const tx = W * 0.88, ty = 9;
      brilho(tx, ty, 9, '#5f9cff', 0.35);
      const tg = x.createRadialGradient(tx - 1.5, ty - 1.5, 0.3, tx, ty, 4.3); tg.addColorStop(0, '#7fb2ff'); tg.addColorStop(1, '#2b55b8');
      circ(tx, ty, 4.2, tg);
      x.save(); x.beginPath(); x.arc(tx, ty, 4.2, 0, 7); x.clip();
      x.fillStyle = '#5fd068'; x.beginPath(); x.ellipse(tx - 0.6, ty - 1.2, 1.6, 2, 0.4, 0, 7); x.fill(); x.beginPath(); x.ellipse(tx + 2.4, ty + 2.2, 1.4, 1, 0, 0, 7); x.fill();
      x.restore();
      circ(tx - 1.6, ty - 2, 0.8, 'rgba(230,242,255,0.7)');
      const fg = x.createRadialGradient(W * 0.12 + 1.2, 30.8, 0.2, W * 0.12 + 2, 31.5, 2.4); fg.addColorStop(0, '#d8c2ae'); fg.addColorStop(1, '#7a6150');
      x.fillStyle = fg; x.beginPath(); x.ellipse(W * 0.12 + 2, 31.5, 2.3, 1.8, 0.3, 0, 7); x.fill();
      // morros ao fundo e na frente
      x.fillStyle = vert(chao - 30, chao, '#5a2744', '#4a1f38'); x.beginPath(); x.moveTo(0, chao);
      for (let i = 0; i <= W; i += 2) x.lineTo(i, chao - 14 - (10 * Math.abs(Math.sin(i * 0.021)) + 6 * Math.sin(i * 0.067)));
      x.lineTo(W, chao); x.closePath(); x.fill();
      x.fillStyle = vert(chao - 10, chao, '#7f3330', '#6e2a2a'); x.beginPath(); x.moveTo(0, chao);
      for (let i = 0; i <= W; i += 2) x.lineTo(i, chao - 4 - 5 * Math.abs(Math.sin(i * 0.043 + 1.3)));
      x.lineTo(W, chao); x.closePath(); x.fill();
      // solo com pedrinhas e crateras
      x.fillStyle = vert(chao, GH, '#b44c2a', '#9c3f24', '#7d311b'); x.fillRect(0, chao, W, GH - chao);
      x.fillStyle = 'rgba(255,190,140,0.18)'; x.fillRect(0, chao, W, 1.2);
      for (let i = 0; i < W * 0.5; i++) {
        x.fillStyle = rnd(i * 5.3) > 0.5 ? 'rgba(110,40,20,0.45)' : 'rgba(220,120,80,0.4)';
        x.beginPath(); x.ellipse(rnd(i * 2.9) * W, chao + 4 + rnd(i * 4.1) * (GH - chao - 4), 0.9, 0.45, 0, 0, 7); x.fill();
      }
      for (const [cx, cy] of [[0.07, 0.86], [0.46, 0.93], [0.7, 0.82]]) {
        x.fillStyle = 'rgba(90,30,15,0.7)'; x.beginPath(); x.ellipse(W * cx + 4.5, GH * cy + 1, 5, 1.6, 0, 0, 7); x.fill();
        x.strokeStyle = 'rgba(230,130,90,0.55)'; x.lineWidth = 0.6; x.beginPath(); x.ellipse(W * cx + 4.5, GH * cy + 1.3, 5, 1.6, 0, 0.1, Math.PI - 0.1); x.stroke();
      }

      // ===== a colônia vista DE LADO (dono 13/12): sem fundação, cada construção apoiada no chão =====
      const base = chao + 5;
      const metal = (a: number, w: number) => { const g = x.createLinearGradient(0, a, 0, a + w); g.addColorStop(0, '#9aa2b2'); g.addColorStop(1, '#4a505e'); return g; };
      const corpoBranco = (y0: number, h: number) => vert(y0, y0 + h, '#ffffff', '#eef1f5', '#c9cfd9', '#9ea5b4');
      const sombraChao = (cx: number, w: number) => { x.fillStyle = 'rgba(30,10,5,0.35)'; x.beginPath(); x.ellipse(cx, base + 0.8, w / 2, 1.6, 0, 0, 7); x.fill(); };
      const janelaRedonda = (a: number, b: number, r: number, acesa: boolean) => {
        circ(a, b, r + 0.5, '#5d6575'); circ(a, b, r, acesa ? '#ffd98a' : '#2a3a52');
        if (acesa) brilho(a, b, r * 3, '#ffd27a', 0.35); circ(a - r * 0.35, b - r * 0.35, r * 0.3, 'rgba(255,255,255,0.7)');
      };
      const rebites = (a: number, b: number, w: number) => { for (let q = a + 1.5; q < a + w - 1; q += 3) circ(q, b, 0.25, 'rgba(60,66,80,0.5)'); };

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

      const comando = (ox: number) => {   // Módulo de Comando: cilindro deitado sobre pés, cúpula de observação e radar
        const w = 36, h = 16, top = base - 3 - h, cx = ox + w / 2;
        sombraChao(cx, w + 4);
        for (const q of [ox + 5, ox + w - 5]) { x.fillStyle = metal(base - 4, 4); x.fillRect(q - 0.6, base - 3.5, 1.2, 3.5); caixa(q - 2, base - 0.6, 4, 0.9, 0.3, '#4a505e'); }
        caixa(ox, top, w, h, h / 2, corpoBranco(top, h));
        x.save(); x.beginPath(); x.roundRect(ox, top, w, h, h / 2); x.clip();
        x.fillStyle = '#f06a2c'; x.fillRect(ox, top + h - 5, w, 1.4); x.fillStyle = 'rgba(20,24,32,0.12)'; x.fillRect(ox, top + h * 0.66, w, h);
        x.strokeStyle = 'rgba(80,88,104,0.3)'; x.lineWidth = 0.25; for (let q = ox + 7; q < ox + w; q += 7) { x.beginPath(); x.moveTo(q, top); x.lineTo(q, top + h); x.stroke(); }
        x.restore();
        // faixa de janelas com consoles acesos
        caixa(ox + 6, top + 4, w - 12, 5, 2, '#1c2633');
        x.save(); x.beginPath(); x.roundRect(ox + 6, top + 4, w - 12, 5, 2); x.clip();
        x.fillStyle = vert(top + 4, top + 9, '#2f5a7a', '#14202c'); x.fillRect(ox + 6, top + 4, w - 12, 5);
        for (let q = ox + 8; q < ox + w - 7; q += 3.2) { caixa(q, top + 6.6, 2.2, 1.4, 0.3, Math.floor(s * 2 + q) % 4 ? '#45d3c8' : '#ffb547'); }
        x.fillStyle = 'rgba(255,255,255,0.22)'; x.beginPath(); x.moveTo(ox + 9, top + 4); x.lineTo(ox + 12, top + 4); x.lineTo(ox + 9, top + 9); x.lineTo(ox + 6, top + 9); x.closePath(); x.fill();
        x.restore();
        brilho(cx, top + 6.5, 16, '#45d3c8', 0.15);
        rebites(ox + 3, top + h - 2, w - 6);
        // escotilha numa ponta, cúpula de observação, antena e radar girando
        caixa(ox + w - 4, top + 5, 3, 7, 1.2, '#9aa2b2'); circ(ox + w - 2.5, top + 8.5, 0.6, '#ffb547');
        x.fillStyle = vert(top - 5, top, 'rgba(200,240,255,0.8)', 'rgba(80,140,180,0.6)'); x.beginPath(); x.ellipse(cx - 6, top + 0.6, 5, 5, 0, Math.PI, 0); x.fill();
        x.strokeStyle = '#c9cfd9'; x.lineWidth = 0.4; for (const a of [0.3, 0.5, 0.7]) { x.beginPath(); x.moveTo(cx - 6 + Math.cos(Math.PI + a * Math.PI) * 5, top + 0.6 + Math.sin(Math.PI + a * Math.PI) * 5); x.lineTo(cx - 6, top + 0.6); x.stroke(); }
        x.strokeStyle = '#8a92a2'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(cx + 8, top + 0.5); x.lineTo(cx + 8, top - 7); x.stroke();
        const giro = Math.cos(s * 1.6);
        x.fillStyle = '#dfe3ea'; x.beginPath(); x.ellipse(cx + 8, top - 7.5, 3.4 * Math.abs(giro) + 0.4, 1.8, 0, 0, 7); x.fill();
        x.strokeStyle = '#8a92a2'; x.lineWidth = 0.3; x.beginPath(); x.ellipse(cx + 8, top - 7.5, 3.4 * Math.abs(giro) + 0.4, 1.8, 0, 0, 7); x.stroke();
        x.strokeStyle = '#6d7484'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(cx + 13, top + 0.5); x.lineTo(cx + 13, top - 10); x.stroke();
        x.fillStyle = '#f06a2c'; x.beginPath(); x.moveTo(cx + 13, top - 10); x.quadraticCurveTo(cx + 15.5, top - 9.4 + Math.sin(s * 4) * 0.4, cx + 17.5, top - 9.8); x.lineTo(cx + 17.5, top - 7.4); x.quadraticCurveTo(cx + 15.5, top - 7 + Math.sin(s * 4 + 1) * 0.4, cx + 13, top - 7.6); x.closePath(); x.fill();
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

      const enfermaria = (ox: number) => {   // enfermaria: módulo branco com cruz vermelha, baia e tanques de O2
        const w = 24, h = 13, top = base - 1 - h, cx = ox + w / 2;
        sombraChao(cx, w + 4);
        for (let q = 0; q < 2; q++) { caixa(ox - 4 + q * 2.2, base - 7, 1.9, 7, 0.9, vert(base - 7, base, '#7be08a', '#2f9a58')); }
        caixa(ox, top, w, h, 3, corpoBranco(top, h));
        x.save(); x.beginPath(); x.roundRect(ox, top, w, h, 3); x.clip();
        x.fillStyle = '#e8403a'; x.fillRect(ox, top + h - 3.2, w, 1); x.fillStyle = 'rgba(20,24,32,0.1)'; x.fillRect(ox, top + h * 0.7, w, h); x.restore();
        caixa(ox + 3, top + 2.6, 5.2, 5.2, 1, '#e8403a'); x.fillStyle = '#ffffff'; x.fillRect(ox + 5, top + 3.4, 1.2, 3.6); x.fillRect(ox + 3.8, top + 4.6, 3.6, 1.2);
        for (const q of [ox + 11, ox + 15]) { caixa(q, top + 3, 3, 3.4, 0.8, '#5d6575'); caixa(q + 0.3, top + 3.3, 2.4, 2.8, 0.6, '#ffe9c0'); brilho(q + 1.5, top + 4.7, 4, '#ffe9c0', 0.3); }
        caixa(ox + w - 5.6, top + 4, 4.2, h - 4, 1, '#9aa2b2'); caixa(ox + w - 5.1, top + 4.6, 3.2, h - 5.2, 0.6, '#5d6575');
        x.fillStyle = Math.floor(s * 2) % 2 ? '#ff4d4d' : '#7a1d1d'; caixa(cx - 1, top - 1.6, 2, 1.6, 0.6, x.fillStyle as string);
        if (Math.floor(s * 2) % 2) brilho(cx, top - 0.8, 4, '#ff4d4d', 0.6);
        rebites(ox + 2, top + h - 1.6, w - 4);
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

      const antena = (ax: number) => {   // antena treliçada com prato e luz vermelha piscando
        sombraChao(ax + 1, 8);
        x.fillStyle = vert(base - 2 - 34, base, '#a9b0be', '#5d6575'); x.fillRect(ax, base - 2 - 34, 1.6, 36);
        x.strokeStyle = '#4a505a'; x.lineWidth = 0.5;
        for (let y = 0; y < 30; y += 5) { x.beginPath(); x.moveTo(ax - 2, base - 2 - 30 + y); x.lineTo(ax + 3.6, base - 2 - 25 + y); x.stroke(); }
        x.fillStyle = vert(base - 2 - 41, base - 2 - 36, '#eef1f5', '#a9b0be'); x.beginPath(); x.ellipse(ax + 0.8, base - 2 - 37, 6, 2.2, 0, Math.PI, 0); x.fill();
        caixa(ax, base - 2 - 37, 1.6, 1.2, 0.3, '#5d6575');
        if (Math.floor(s * 1.6) % 2 === 0 || parado) { brilho(ax + 0.8, base - 2 - 42, 4, '#ff4d4d', 0.7); circ(ax + 0.8, base - 2 - 42, 0.9, '#ffb0a0'); }
      };

      // distribuição: tudo cabe na largura (no celular a fileira inteira encolhe junto)
      const todos: [number, (ox: number) => void, number][] = [
        [8, (o) => { x.save(); x.translate(o + 3, base); x.scale(0.72, 0.72); x.translate(-(o + 3), -base); antena(o + 3); x.restore(); }, 3],
        [36, estufa, 9], [14, (o) => capsula(o, '#3f8efc', true), 4], [36, comando, 9], [34, oficina, 9],
        [24, enfermaria, 2], [14, (o) => capsula(o, '#4ed37a', false), 1], [20, (o) => foguete(o + 10), 5],
      ];
      // tela estreita (celular): em vez de encolher tudo, sai primeiro o que é menos importante (nunca estufa, comando e oficina)
      const vao = 7, larg = (l: typeof todos) => l.reduce((a, [w]) => a + w, 0) + vao * (l.length - 1);
      let lista = todos.slice();
      for (const corte of [1, 2, 3, 4, 5]) { if ((W * 0.92) / larg(lista) >= 0.85) break; lista = lista.filter((it) => it[2] !== corte); }
      const itens = lista.map(([w, fn]) => [w, fn] as [number, (ox: number) => void]);
      const larguraTotal = itens.reduce((a, [w]) => a + w, 0) + vao * (itens.length - 1);
      // mesma escala para todas as construções e o espaço igual entre elas; centrado na tela
      const util = W * 0.92, eb = Math.min(1.15, util / larguraTotal);
      let ox = (W - larguraTotal * eb) / 2;
      escalaColono = Math.max(0.8, 1.2 * (eb / 1.15));
      for (const [w, fn] of itens) {
        x.save(); x.translate(ox, base); x.scale(eb, eb); x.translate(-ox, -base);
        fn(ox); x.restore();
        ox += (w + vao) * eb;
      }

      // colonos (os de trás primeiro): o astronauta do mapa, nas cores de um traje de colono
      modoLonge(S * dpr * 2);
      const ordem = [...gente].sort((a, b) => a.y - b.y);
      for (const g of ordem) {
        if (!parado) {
          if (g.pausa > 0) g.pausa -= dt * 60;
          else { g.x += (g.v / 6) * dt * 60; if (rnd(g.x * 999 + s) > 0.997) g.pausa = 90; }
          if (g.x < 0.03 || g.x > 0.97) { g.v *= -1; g.x = Math.min(0.97, Math.max(0.03, g.x)); }
        }
        const anda = g.pausa <= 0 && !parado;
        x.save(); x.translate(g.x * W, g.y * GH); x.scale(escalaColono, escalaColono);
        astronautaNovo(x, 0, 0, anda ? (g.v > 0 ? 'l' : 'o') : 's', anda ? 'anda' : 'parado', s * 7 + g.f, g.cores, true, s);
        x.restore();
      }
      // poeira
      for (let i = 0; i < 14; i++) {
        const dx = (rnd(i) * W + s * (6 + rnd(i + 2) * 10)) % W, dy = chao - 6 + rnd(i + 5) * (GH - chao) + Math.sin(s + i) * 2;
        circ(dx, dy, 0.5, 'rgba(232,160,122,0.35)');
      }
      if (!parado) raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [colonos]);
  return <canvas ref={cv} className="capa-anim" aria-hidden="true" />;
}
