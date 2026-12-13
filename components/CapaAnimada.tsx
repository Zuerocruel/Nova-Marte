'use client';

import { useEffect, useRef } from 'react';
import { astronautaNovo, modoLonge } from '@/lib/arte-nova';
import { coresDoSeed } from './ColonoNovo';

/**
 * Capa animada da página inicial: A MESMA CENA da capa antiga em pixel art (dono 13/12: "igual a quando era só pixel
 * art, com o toque gráfico novo"), redesenhada com formas suaves, degradês e brilho:
 * céu noturno roxo, estrelas piscando e uma estrela cadente, a Terra e Fobos, dois morros, chão com crateras,
 * antena com luz piscando, estufa, três módulos ligados por tubo, painéis solares, foguete na plataforma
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
    const n = Math.max(6, Math.min(18, colonos));
    const gente = Array.from({ length: n }, (_, i) => ({
      x: rnd(i + 1), y: 0.74 + rnd(i + 9) * 0.2, v: (0.004 + rnd(i + 4) * 0.008) * (rnd(i + 7) > 0.5 ? 1 : -1), pausa: 0,
      cores: { ...coresDoSeed(1 + Math.floor(rnd(i + 21) * 9000)), cabeca: undefined }, f: rnd(i + 3) * 9,
    }));
    const medir = () => {
      const r = c.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      S = Math.max(1, r.height) / GH; W = Math.max(200, r.width / S);
      c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    };
    medir();
    const ro = new ResizeObserver(medir); ro.observe(c);
    const chao = Math.round(GH * 0.64);
    const circ = (a: number, b: number, r: number, cor: string | CanvasGradient) => { x.fillStyle = cor; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    const caixa = (a: number, b: number, w: number, h: number, r: number, cor: string | CanvasGradient) => { x.fillStyle = cor; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
    const vert = (y0: number, y1: number, ...cores: string[]) => { const g = x.createLinearGradient(0, y0, 0, y1); cores.forEach((cc, i) => g.addColorStop(i / (cores.length - 1), cc)); return g; };
    const brilho = (a: number, b: number, r: number, cor: string, al: number) => {
      const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = al; circ(a, b, r, g); x.globalAlpha = 1;
    };

    let ultimo = performance.now(), s = 0;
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

      // antena com luz piscando
      const ax = W * 0.08;
      x.fillStyle = vert(chao - 34, chao + 2, '#a9b0be', '#5d6575'); x.fillRect(ax, chao - 34, 1.6, 36);
      x.strokeStyle = '#4a505a'; x.lineWidth = 0.5;
      for (let y = 0; y < 30; y += 5) { x.beginPath(); x.moveTo(ax - 2, chao - 30 + y); x.lineTo(ax + 3.6, chao - 25 + y); x.stroke(); }
      x.fillStyle = vert(chao - 41, chao - 36, '#eef1f5', '#a9b0be'); x.beginPath(); x.ellipse(ax + 0.8, chao - 37, 6, 2.2, 0, Math.PI, 0); x.fill();
      caixa(ax, chao - 37, 1.6, 1.2, 0.3, '#5d6575');
      if (Math.floor(s * 1.6) % 2 === 0 || parado) { brilho(ax + 0.8, chao - 42, 4, '#ff4d4d', 0.7); circ(ax + 0.8, chao - 42, 0.9, '#ffb0a0'); }

      // estufa (cúpula de vidro com plantas)
      const ex = W * 0.22, ey = chao + 6;
      x.fillStyle = 'rgba(30,10,5,0.35)'; x.beginPath(); x.ellipse(ex + 1, ey + 1.5, 16, 2.2, 0, 0, 7); x.fill();
      for (let a = -11; a <= 11; a += 3) {
        const h = 4 + rnd(a) * 4;
        x.fillStyle = a % 2 ? '#3f9a4a' : '#5cc36c'; x.beginPath(); x.ellipse(ex + a + 1, ey - 3 - h / 2, 1.6, h / 2 + 0.6, 0, 0, 7); x.fill();
        circ(ex + a + 1.6, ey - 3 - h * 0.7, 0.5, '#ff6a5a');
      }
      const vg = x.createRadialGradient(ex - 5, ey - 8, 1, ex, ey - 3, 14); vg.addColorStop(0, 'rgba(225,255,248,0.6)'); vg.addColorStop(1, 'rgba(110,210,190,0.28)');
      x.fillStyle = vg; x.beginPath(); x.ellipse(ex, ey, 13, 9.8, 0, Math.PI, 0); x.fill();
      x.strokeStyle = 'rgba(235,252,255,0.65)'; x.lineWidth = 0.35;
      for (let a = 1; a < 6; a++) { x.beginPath(); x.ellipse(ex, ey, Math.abs(13 * Math.cos((a * Math.PI) / 6)) + 0.05, 9.8, 0, Math.PI, 0); x.stroke(); }
      x.beginPath(); x.ellipse(ex, ey, 13, 4.5, 0, Math.PI, 0); x.stroke();
      caixa(ex - 14, ey - 0.5, 29, 2.4, 0.8, vert(ey - 0.5, ey + 2, '#7a818f', '#3a3f4a'));
      circ(ex - 5, ey - 7, 1, 'rgba(255,255,255,0.7)');

      // módulos habitacionais ligados por tubo
      const mods = [[0.36, 18, 13], [0.5, 22, 16], [0.62, 16, 12]];
      caixa(W * 0.36, chao + 0.6, W * 0.28, 2.6, 1.3, vert(chao, chao + 3.2, '#9aa2b2', '#4a505e'));
      mods.forEach(([mx, w, h], i) => {
        const bx = W * mx, by = chao + 4 - h;
        x.fillStyle = 'rgba(30,10,5,0.35)'; x.beginPath(); x.ellipse(bx + w / 2 + 1, chao + 4.4, w / 2 + 2, 1.5, 0, 0, 7); x.fill();
        caixa(bx, by, w, h, 3, vert(by, by + h, '#ffffff', '#dfe3ea', '#a9b0be'));
        x.save(); x.beginPath(); x.roundRect(bx, by, w, h, 3); x.clip();
        x.fillStyle = '#f06a2c'; x.fillRect(bx, by, w, 2.2);
        x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(bx + w * 0.72, by, w * 0.28, h);
        x.fillStyle = 'rgba(60,66,80,0.5)'; x.fillRect(bx, by + h - 3, w, 3);
        x.restore();
        for (let j = 0; j < Math.floor(w / 6); j++) {
          const quente = Math.floor(s * 0.3 + i + j) % 5 === 0, wx = bx + 4.5 + j * 6, wy = by + 6.5;
          circ(wx, wy, 1.9, '#3a3f4a');
          circ(wx, wy, 1.45, quente ? '#ffd04a' : '#ffe9a0');
          brilho(wx, wy, 4, '#ffd27a', quente ? 0.5 : 0.25);
        }
        caixa(bx + w / 2 - 1.8, by - 2, 3.6, 2.2, 0.8, '#9aa2b2');   // escotilha no teto
      });

      // painéis solares
      for (let i = 0; i < 3; i++) {
        const sx = W * 0.7 + i * 9;
        x.fillStyle = '#5a6170'; x.fillRect(sx + 3, chao + 2, 1, 4);
        x.save(); x.translate(sx + 3.5, chao + 0.5); x.transform(1, 0, -0.35, 1, 0, 0);
        caixa(-3.5, -2, 7, 4, 0.5, vert(-2, 2, '#4f6fd8', '#22307a'));
        x.strokeStyle = 'rgba(160,190,255,0.5)'; x.lineWidth = 0.2;
        for (let q = -2; q <= 2; q += 1.75) { x.beginPath(); x.moveTo(q, -2); x.lineTo(q, 2); x.stroke(); }
        x.beginPath(); x.moveTo(-3.5, 0); x.lineTo(3.5, 0); x.stroke();
        x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(-3.3, -1.9, 2.4, 1.2);
        x.restore();
      }

      // foguete na plataforma
      const fx = W * 0.9, fy = chao + 2;
      x.fillStyle = 'rgba(30,10,5,0.35)'; x.beginPath(); x.ellipse(fx + 1, fy + 3.4, 12, 1.6, 0, 0, 7); x.fill();
      caixa(fx - 10.5, fy, 21, 3, 1, vert(fy, fy + 3, '#5d6068', '#2a2c32'));
      for (const d of [-8, 7]) { brilho(fx + d + 1, fy + 1.4, 2.4, '#ffd04a', 0.5 + 0.5 * Math.sin(s * 3 + d)); circ(fx + d + 1, fy + 1.4, 0.5, '#ffe9a8'); }
      x.fillStyle = '#c64f24';
      for (const d of [-1, 1]) { x.beginPath(); x.moveTo(fx + 0.5 + d * 2.4, fy - 9); x.quadraticCurveTo(fx + 0.5 + d * 5, fy - 4, fx + 0.5 + d * 5, fy); x.lineTo(fx + 0.5 + d * 2.4, fy - 1); x.closePath(); x.fill(); }
      const cg = x.createLinearGradient(fx - 2, 0, fx + 3, 0); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.6, '#e4e6f0'); cg.addColorStop(1, '#9ea5b4');
      caixa(fx - 2, fy - 20, 5, 20, 1, cg);
      x.fillStyle = vert(fy - 27, fy - 19, '#ff8a4a', '#c64f24'); x.beginPath(); x.moveTo(fx - 2, fy - 19.5); x.quadraticCurveTo(fx - 1.6, fy - 25, fx + 0.5, fy - 27); x.quadraticCurveTo(fx + 2.6, fy - 25, fx + 3, fy - 19.5); x.closePath(); x.fill();
      x.fillStyle = '#f06a2c'; x.fillRect(fx - 2, fy - 10, 5, 1);
      circ(fx + 0.5, fy - 14, 1.5, '#2a2f38'); circ(fx + 0.5, fy - 14, 1.1, '#45d3c8'); circ(fx + 0.1, fy - 14.4, 0.35, '#e6fbff');
      if (!parado) { const fl = 1.5 + (Math.sin(s * 30) + 1) * 0.6; x.fillStyle = vert(fy - 1, fy + fl, '#fff6d0', 'rgba(255,150,60,0)'); x.beginPath(); x.ellipse(fx + 0.5, fy - 0.5 + fl / 2, 1.3, fl / 2 + 0.3, 0, 0, 7); x.fill(); }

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
        x.save(); x.translate(g.x * W, g.y * GH); x.scale(1.05, 1.05);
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
