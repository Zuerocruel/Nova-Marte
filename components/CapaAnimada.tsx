'use client';

import { useEffect, useRef } from 'react';
import { astronautaNovo, habitacaoNova, modoLonge, roverNovo, petNovo } from '@/lib/arte-nova';
import { coresDoSeed } from './ColonoNovo';

/**
 * Capa animada da página inicial no ESTILO NOVO (13/12/2026), no lugar da paisagem em pixel:
 * céu com degradê, estrelas piscando, a Terra e Fobos passando, morros em camadas, a fileira de casas da colônia
 * (as mesmas do mapa ao vivo) com janelas acendendo, antena e estufa com luz, colonos andando nas cores do
 * cadastro, um rover e um pet. Com "reduzir movimento" fica parada.
 */
function rnd(s: number) { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const CORES_CASA = ['#3f8efc', '#f06a2c', '#45d3c8', '#ffb547', '#b48cff', '#4ed37a', '#ff7aa8'];

export default function CapaAnimada({ colonos = 10 }: { colonos?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!;
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, W = 1200, H = 520, dpr = 1, k = 3.4;
    const n = Math.max(6, Math.min(14, colonos));
    const gente = Array.from({ length: n }, (_, i) => ({
      x: rnd(i + 1), prof: rnd(i + 9), v: (0.012 + rnd(i + 4) * 0.02) * (rnd(i + 7) > 0.5 ? 1 : -1),
      cores: { ...coresDoSeed(1 + Math.floor(rnd(i + 21) * 9000)), cabeca: undefined }, pausa: 0, acao: 'anda' as string, f: rnd(i) * 9,
    }));
    const estrelas = Array.from({ length: 110 }, (_, i) => ({ x: rnd(i + 50), y: rnd(i + 90) * 0.55, b: rnd(i + 130), r: 0.5 + rnd(i + 170) * 1.1 }));
    const medir = () => {
      const r = c.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(320, r.width); H = Math.max(240, r.height);
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      k = Math.max(2.2, Math.min(4.2, H / 150));   // px por unidade da arte nova (colono ~ 40 px no computador)
    };
    medir();
    const ro = new ResizeObserver(medir); ro.observe(c);

    const morro = (base: number, amp: number, s: number, cor: string, desloc: number) => {
      x.fillStyle = cor; x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= 80; i++) {
        const px = (W * i) / 80, u = i * 0.3 + desloc;
        x.lineTo(px, H * base - amp * (0.6 + 0.4 * Math.sin(u * 0.9 + s) + 0.25 * Math.sin(u * 2.7 + s * 2)));
      }
      x.lineTo(W, H); x.closePath(); x.fill();
    };

    let ultimo = performance.now(), tempo = 0;
    const quadro = (agora: number) => {
      const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora; tempo += parado ? 0 : dt;
      const t = tempo;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.imageSmoothingEnabled = true;
      // céu
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0d0f15'); g.addColorStop(0.42, '#2c2333'); g.addColorStop(0.62, '#7a4639'); g.addColorStop(0.7, '#c27a55');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (const e of estrelas) {
        const b = 0.25 + 0.6 * Math.abs(Math.sin(t * (0.6 + e.b) + e.b * 20)) * (1 - e.y);
        x.fillStyle = `rgba(255,255,255,${b})`; x.beginPath(); x.arc(e.x * W, e.y * H, e.r, 0, 7); x.fill();
      }
      // sol baixo, Terra e Fobos passando devagar
      const sol = x.createRadialGradient(W * 0.72, H * 0.6, 0, W * 0.72, H * 0.6, H * 0.6);
      sol.addColorStop(0, 'rgba(255,230,200,0.7)'); sol.addColorStop(0.12, 'rgba(255,200,160,0.35)'); sol.addColorStop(1, 'rgba(255,180,140,0)');
      x.fillStyle = sol; x.fillRect(0, 0, W, H);
      const terra = x.createRadialGradient(W * 0.14 - 2, H * 0.16 - 2, 0.5, W * 0.14, H * 0.16, 5);
      terra.addColorStop(0, '#d8f0ff'); terra.addColorStop(1, '#3f8efc'); x.fillStyle = terra; x.beginPath(); x.arc(W * 0.14, H * 0.16, 4, 0, 7); x.fill();
      const fx = ((0.55 + t * 0.006) % 1.2) * W - W * 0.1, fy = H * (0.2 + 0.06 * Math.sin(t * 0.03));
      const fob = x.createRadialGradient(fx - 4, fy - 4, 1, fx, fy, 13); fob.addColorStop(0, '#e9dccb'); fob.addColorStop(1, '#6f5f52');
      x.fillStyle = fob; x.beginPath(); x.arc(fx, fy, 12, 0, 7); x.fill();
      // morros com parallax lento
      morro(0.64, H * 0.08, 1, '#8a4a38', t * 0.01);
      morro(0.7, H * 0.06, 4, '#7a3a28', t * 0.02);
      const neb = x.createLinearGradient(0, H * 0.55, 0, H * 0.75); neb.addColorStop(0, 'rgba(230,150,110,0)'); neb.addColorStop(1, 'rgba(230,150,110,0.25)');
      x.fillStyle = neb; x.fillRect(0, H * 0.55, W, H * 0.2);
      // chão
      const chaoY = H * 0.72;
      const ch = x.createLinearGradient(0, chaoY, 0, H); ch.addColorStop(0, '#b9643c'); ch.addColorStop(1, '#5e2812');
      x.fillStyle = ch; x.fillRect(0, chaoY, W, H - chaoY);
      x.fillStyle = 'rgba(60,20,8,0.18)';
      for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(rnd(i + 300) * W, chaoY + 8 + rnd(i + 340) * (H - chaoY - 10), 8 + rnd(i + 380) * 26, 2.5 + rnd(i + 420) * 3, 0, 0, 7); x.fill(); }

      modoLonge(9);
      // antena com luz piscando (ao fundo, à esquerda)
      const ax = W * 0.08, ay = chaoY + 4;
      x.strokeStyle = '#8a92a2'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax, ay - k * 26); x.stroke();
      for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(ax - k * 2.2 * (1 - i / 7), ay - k * 4.2 * i); x.lineTo(ax + k * 2.2 * (1 - i / 7), ay - k * 4.2 * i); x.stroke(); }
      x.strokeStyle = '#cfd5df'; x.lineWidth = 2; x.beginPath(); x.ellipse(ax + k * 2.2, ay - k * 24, k * 3, k * 1.4, -0.5, 0, Math.PI); x.stroke();
      const pisca = 0.5 + 0.5 * Math.sin(t * 4);
      const lz = x.createRadialGradient(ax, ay - k * 26, 0, ax, ay - k * 26, 10); lz.addColorStop(0, `rgba(255,80,60,${0.4 + 0.6 * pisca})`); lz.addColorStop(1, 'rgba(255,80,60,0)');
      x.fillStyle = lz; x.beginPath(); x.arc(ax, ay - k * 26, 10, 0, 7); x.fill();

      // fileira de casas (as mesmas do mapa), espaçadas pela largura da tela
      const casas = Math.max(3, Math.min(8, Math.floor(W / (k * 34))));
      for (let i = 0; i < casas; i++) {
        const hx = W * (0.15 + (0.66 * i) / Math.max(1, casas - 1)) - k * 9, hy = chaoY - k * 2 + (i % 2) * k * 3;
        const luz = Math.sin(t * 0.25 + i * 1.7) > -0.3;
        x.save(); x.translate(hx, hy); x.scale(k, k);
        habitacaoNova(x, 0, 0, CORES_CASA[i % CORES_CASA.length], luz, k * dpr, t);
        x.restore();
      }
      // estufa (cúpula de vidro com plantas e brilho verde)
      const ex = W * 0.9, ey = chaoY + k * 8;
      x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.ellipse(ex, ey + 2, k * 11, k * 2, 0, 0, 7); x.fill();
      x.fillStyle = '#3a3f4a'; x.beginPath(); x.roundRect(ex - k * 10, ey - k * 2, k * 20, k * 3, k); x.fill();
      const vid = x.createRadialGradient(ex - k * 3, ey - k * 9, k, ex, ey - k * 4, k * 11);
      vid.addColorStop(0, 'rgba(200,255,230,0.55)'); vid.addColorStop(1, 'rgba(70,180,140,0.25)');
      for (let p = 0; p < 7; p++) { x.fillStyle = p % 2 ? '#3d9a52' : '#5cc36c'; x.beginPath(); x.ellipse(ex - k * 7 + p * k * 2.3, ey - k * 3 - (p % 3) * k, k * 1.3, k * 2, 0, 0, 7); x.fill(); }
      x.fillStyle = vid; x.beginPath(); x.ellipse(ex, ey - k * 2, k * 9.5, k * 9, 0, Math.PI, 0); x.fill();
      x.strokeStyle = 'rgba(230,250,255,0.6)'; x.lineWidth = 1.2;
      for (let a = 1; a < 6; a++) { x.beginPath(); x.ellipse(ex, ey - k * 2, Math.abs(k * 9.5 * Math.cos((a * Math.PI) / 6)) + 0.1, k * 9, 0, Math.PI, 0); x.stroke(); }

      // rover indo e voltando na frente
      const rv = Math.sin(t * 0.12), rdir = Math.cos(t * 0.12) >= 0 ? 1 : -1;
      const pessoas: { y: number; d: () => void }[] = [];
      const rx = W * (0.5 + rv * 0.38), ry = H * 0.93;
      pessoas.push({ y: ry, d: () => { x.save(); x.translate(rx, ry); x.scale(k * 0.95, k * 0.95); roverNovo(x, 0, 0, rdir, t, true, '#f06a2c'); x.restore(); } });
      // pet correndo atrás de um colono
      const px = ((t * 0.035) % 1.3) * W - W * 0.15, py = H * 0.86;
      pessoas.push({ y: py, d: () => { x.save(); x.translate(px, py); x.scale(k * 1.1, k * 1.1); petNovo(x, 0, 0, { especie: 'cachorro', seed: 3, dir: 1, t, pose: 'correndo', pulo: 0 }); x.restore(); } });
      // colonos andando (cores do cadastro), param de vez em quando para olhar o céu ou conversar
      for (const p of gente) {
        if (p.pausa > 0) p.pausa -= dt;
        else {
          p.x += p.v * dt;
          if (p.x < -0.05 || p.x > 1.05) p.v *= -1;
          if (rnd(Math.floor(t * 2) + p.f * 100) < dt * 0.5) { p.pausa = 2 + rnd(p.f + t) * 3; p.acao = rnd(p.f + t * 3) > 0.5 ? 'ceu' : 'conversa'; }
        }
        const andando = p.pausa <= 0;
        const yy = H * (0.78 + p.prof * 0.17), esc = k * (0.85 + p.prof * 0.35), xx = p.x * W;
        pessoas.push({ y: yy, d: () => {
          x.save(); x.translate(xx, yy); x.scale(esc, esc);
          astronautaNovo(x, 0, 0, andando ? (p.v > 0 ? 'l' : 'o') : 's', andando ? 'anda' : p.acao, t * 7 + p.f, p.cores, true, t);
          x.restore();
        } });
      }
      pessoas.sort((a, b) => a.y - b.y).forEach((p) => p.d());
      // poeira fina passando
      x.fillStyle = 'rgba(255,220,190,0.12)';
      for (let i = 0; i < 30; i++) { const dx = ((rnd(i + 600) * W + t * (20 + rnd(i) * 30)) % (W + 40)) - 20; x.beginPath(); x.arc(dx, H * (0.5 + rnd(i + 640) * 0.5), 1 + rnd(i + 680) * 1.5, 0, 7); x.fill(); }
      if (!parado) raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [colonos]);
  return <canvas ref={cv} className="capa-anim" aria-hidden="true" />;
}
