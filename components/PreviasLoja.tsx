'use client';

import { useEffect, useRef } from 'react';
import { capsulaNova, modoLonge, petNovo, roverNovo } from '@/lib/arte-nova';
import type { EspeciePet } from '@/lib/pet-arte';
import type { PosePet } from '@/lib/pet';

/**
 * Prévias animadas da loja, com a MESMA arte do Mundo ao vivo (arte nova, lib/arte-nova.ts, desde 13/12/2026).
 * A cena é desenhada em unidades do mundo (ESC px por unidade) num canvas nítido (devicePixelRatio).
 */
const W = 320, H = 200;
function useCena(esc: number, quadro: (c: CanvasRenderingContext2D, t: number) => void, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d');
    if (!cv || !c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const desenha = (ms: number) => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true;
      fundo(c);
      modoLonge(esc * dpr);
      c.save(); c.scale(esc, esc); quadro(c, ms / 1000); c.restore();
      if (!parado) raf = requestAnimationFrame(desenha);
    };
    raf = requestAnimationFrame(desenha);
    return () => cancelAnimationFrame(raf);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return ref;
}

/** Céu de fim de tarde, morros ao longe e chão de Marte (o fundo de todas as prévias). */
function fundo(c: CanvasRenderingContext2D) {
  const hz = H * 0.42;
  const ceu = c.createLinearGradient(0, 0, 0, hz);
  ceu.addColorStop(0, '#1d2233'); ceu.addColorStop(0.6, '#6a4552'); ceu.addColorStop(1, '#d48a66');
  c.fillStyle = ceu; c.fillRect(0, 0, W, hz);
  c.fillStyle = '#a8604a'; c.beginPath(); c.moveTo(0, hz);
  for (let x = 0; x <= W; x += 8) c.lineTo(x, hz - 10 - 8 * Math.sin(x / 40) - 5 * Math.sin(x / 13));
  c.lineTo(W, hz); c.closePath(); c.fill();
  const chao = c.createLinearGradient(0, hz, 0, H);
  chao.addColorStop(0, '#c2673d'); chao.addColorStop(1, '#86391b');
  c.fillStyle = chao; c.fillRect(0, hz, W, H - hz);
  c.fillStyle = 'rgba(60,20,8,0.16)';
  for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse((i * 73) % W, hz + 12 + ((i * 41) % (H - hz - 14)), 10 + (i % 4) * 5, 3, 0, 0, 7); c.fill(); }
}

export function PreviaCapsula({ variante }: { variante: string }) {
  const ref = useCena(3.4, (c, t) => capsulaNova(c, 30, 18, variante, '#3f8efc', true, 3.4 * 2, t), [variante]);
  return <canvas ref={ref} style={{ aspectRatio: `${W} / ${H}` }} className="previa-loja" role="img" aria-label={`Prévia da cápsula ${variante}`} />;
}

const POSES: PosePet[] = ['andando', 'andando', 'sentado', 'parado', 'pulando', 'cocando', 'correndo', 'sentado'];
export function PreviaPet({ especie }: { especie: EspeciePet }) {
  const ref = useCena(9, (c, t) => {
    const j = Math.floor(t / 1.6), pose = POSES[j % POSES.length];
    const anda = pose === 'andando' || pose === 'correndo';
    const v = pose === 'correndo' ? 2.2 : 1.2;
    const x = 17.8 + (anda ? Math.sin(t * v) * 7 : 0);
    const dir = anda ? (Math.cos(t * v) >= 0 ? 1 : -1) : 1;
    petNovo(c, x, 17, { especie, seed: 3, dir, t, pose, pulo: pose === 'pulando' ? Math.abs(Math.sin(t * 7)) * 2 : 0 });
  }, [especie]);
  return <canvas ref={ref} style={{ aspectRatio: `${W} / ${H}` }} className="previa-loja" role="img" aria-label={`Prévia do pet: ${especie}`} />;
}

export function PreviaRover() {
  const ref = useCena(6, (c, t) => {
    const vai = Math.sin(t * 0.8), dir = Math.cos(t * 0.8) >= 0 ? 1 : -1;
    roverNovo(c, 26.6 + vai * 10, 29, dir, t, true, '#f06a2c');
  }, []);
  return <canvas ref={ref} style={{ aspectRatio: `${W} / ${H}` }} className="previa-loja" role="img" aria-label="Prévia do rover" />;
}
