'use client';

import { useEffect, useRef } from 'react';
import { astronautaNovo, habitacaoNova, modoLonge, predioNovo, roverNovo } from '@/lib/arte-nova';
import { coresDoSeed } from './ColonoNovo';

/**
 * Ilustração de cada passo em "Como funciona", com a arte do mapa. Fundo transparente e chão na borda de baixo: as três
 * ficam apoiadas na mesma trilha (ver .rota no inicio.css). Só anima enquanto está na tela.
 */
const W = 300, H = 190;
const SEEDS = [4182, 911, 6420, 2755];

export default function CenaPasso({ passo }: { passo: 'colono' | 'casa' | 'serie' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext('2d')!, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const eu = { ...coresDoSeed(SEEDS[0]), cabeca: undefined };
    let raf = 0, naTela = false;
    const boneco = (px: number, e: number, acao: string, cores: object, t: number) => {
      modoLonge(e * dpr); c.save(); c.translate(px, H - 8); c.scale(e, e); astronautaNovo(c, 0, 0, 's', acao, 0, cores, true, t); c.restore();
    };
    const quadro = (ms: number) => {
      const t = parado ? 0 : Math.max(0, ms / 1000);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      if (passo === 'colono') {   // as outras combinações ficam apagadas atrás; a do meio é a escolhida
        const i = Math.floor(t / 2.4);
        c.globalAlpha = 0.28; [[62, 1], [238, 2]].forEach(([px, k]) => boneco(px, 8.6, 'parado', coresDoSeed(SEEDS[(i + k) % 4]), t + k)); c.globalAlpha = 1;
        boneco(150, 13, t % 2.4 > 1.6 ? 'ceu' : 'parado', coresDoSeed(SEEDS[i % 4]), t);
      } else if (passo === 'casa') {
        c.save(); c.translate(66, H - 12 - 15.8 * 7.4); c.scale(7.4, 7.4); habitacaoNova(c, 0, 0, '#f06a2c', true, 6, t); c.restore();
        boneco(232, 6.4, t % 6 > 4.4 ? 'ceu' : 'parado', eu, t);
      } else {   // o episódio sendo filmado: o quadro da câmera em volta da cena
        c.save(); c.beginPath(); c.roundRect(34, 20, 232, 146, 8); c.clip();
        const g = c.createLinearGradient(0, 20, 0, 166);
        g.addColorStop(0, '#1a1112'); g.addColorStop(0.5, '#7a321c'); g.addColorStop(0.72, '#dd8c57'); g.addColorStop(0.73, '#a9532f'); g.addColorStop(1, '#5a2614');
        c.fillStyle = g; c.fillRect(34, 20, 232, 146);
        c.save(); c.translate(118, 141 - 44 * 2.2); c.scale(2.2, 2.2); predioNovo(c, { tipo: 'comando', x: 0, y: 0, w: 3, h: 3, semPlataforma: true }, 1, true, 4, t); c.restore();
        c.save(); c.translate(((t * 16) % 330) + 10, 156); c.scale(2.4, 2.4); roverNovo(c, 0, 0, 1, t, !parado, '#f06a2c'); c.restore();
        c.restore();
        boneco(84, 7.6, t % 5 > 3.2 ? 'conversa' : 'parado', eu, t);
        c.strokeStyle = '#ffd9b0'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
        for (const [px, py, dx, dy] of [[26, 12, 1, 1], [274, 12, -1, 1], [26, 174, 1, -1], [274, 174, -1, -1]]) { c.moveTo(px + dx * 20, py); c.lineTo(px, py); c.lineTo(px, py + dy * 20); }
        c.stroke();
        if (Math.floor(t * 1.2) % 2 === 0) { c.fillStyle = '#ff5a3c'; c.beginPath(); c.arc(250, 34, 4, 0, 7); c.fill(); }
      }
      if (!parado && naTela) raf = requestAnimationFrame(quadro);
    };
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); naTela = e.isIntersecting; if (naTela) raf = requestAnimationFrame(quadro); });
    io.observe(cv); quadro(0);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [passo]);
  return <canvas ref={ref} className="rota-arte" style={{ aspectRatio: `${W} / ${H}` }} aria-hidden="true" />;
}
