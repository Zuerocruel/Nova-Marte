'use client';

import { useEffect, useRef } from 'react';
import { astronautaNovo, modoLonge } from '@/lib/arte-nova';
import { gerarSprite } from '@/lib/sprite';

/**
 * O colono no ESTILO NOVO (13/12/2026), igual ao do Mundo ao vivo: astronauta com o traje nas cores do cadastro
 * (roupa = tronco e braços, calça = pernas), sem capacete para mostrar pele e cabelo. Substitui os bonecos em pixel do cadastro, perfil, chat e loja de moedas.
 *   modo 'corpo' = o boneco inteiro; 'cabeca' = só o capacete (avatar pequeno do chat).
 *   traje = traje comprado com moedas (troca roupa e calça); animado = respira e acena de vez em quando.
 */
export type TrajeSimples = { corpo?: string; calca?: string; detalhe?: string } | null | undefined;

export function coresDoSeed(seed: number, traje?: TrajeSimples) {
  const m = gerarSprite(seed);
  return { acento: traje?.corpo || m[7][4] || '#3f8efc', acento2: traje?.calca || traje?.corpo || m[9][4] || '#3f8efc',
           // rosto sem capacete (pele e cabelo/chapéu escolhidos no cadastro), para a pessoa se reconhecer
           cabeca: { pele: m[4][4] || '#e0ac7e', cabelo: m[1][4] || '#2b1b10' } };
}

export default function ColonoNovo({ seed, tamanho = 120, modo = 'corpo', traje, animado = false, fundo = true, className, rotulo }: {
  seed: number; tamanho?: number; modo?: 'corpo' | 'cabeca'; traje?: TrajeSimples; animado?: boolean; fundo?: boolean; className?: string; rotulo?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const chaveTraje = JSON.stringify(traje ?? null);
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d');
    if (!cv || !c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = tamanho;
    cv.width = W * dpr; cv.height = W * dpr;
    const cores = coresDoSeed(seed, traje);
    const cabeca = modo === 'cabeca';
    const k = cabeca ? W / 5.2 : W / 17;              // px por unidade da arte nova
    const oy = cabeca ? W * 0.5 + 9.8 * k : W * 0.9;  // onde ficam os pés
    const parado = !animado || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const quadro = (ms: number) => {
      const t = ms / 1000;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, W);
      if (fundo) {
        const g = c.createRadialGradient(W * 0.5, W * 0.38, W * 0.05, W * 0.5, W * 0.5, W * 0.75);
        g.addColorStop(0, '#3a2f3c'); g.addColorStop(0.55, '#7d4433'); g.addColorStop(1, '#3a1a10');
        c.fillStyle = g; c.fillRect(0, 0, W, W);
        if (!cabeca) {   // chão
          const ch = c.createLinearGradient(0, W * 0.78, 0, W); ch.addColorStop(0, '#c2673d'); ch.addColorStop(1, '#7d3519');
          c.fillStyle = ch; c.fillRect(0, W * 0.8, W, W * 0.2);
        }
      }
      modoLonge(k * dpr * 2);
      const acena = !parado && t % 5 > 3.6;
      c.save(); c.translate(W / 2, oy); c.scale(k, k);
      astronautaNovo(c, 0, 0, 's', acena ? 'ceu' : 'parado', 0, cores, true, parado ? 0 : t);
      c.restore();
      if (!parado) raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => cancelAnimationFrame(raf);
  }, [seed, tamanho, modo, chaveTraje, animado, fundo]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className={className} style={{ width: tamanho, height: tamanho }} role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true} />;
}
