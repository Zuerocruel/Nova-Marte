'use client';
import { useEffect, useRef } from 'react';
import { cenaLote, cenaProduto, type Escolha } from './loja-cenas';

/** Tela que se ajusta ao espaço, desenha a ~30 quadros por segundo e só enquanto está visível (parada com "reduzir movimento"). */
export function useCena(quadro: (c: CanvasRenderingContext2D, W: number, H: number, dpr: number, t: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null), atual = useRef(quadro);
  atual.current = quadro;
  const pintar = useRef<() => void>(() => {});
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d');
    if (!cv || !c) return;
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, W = 0, H = 0, dpr = 1, ultimo = -99, vis = false;
    const desenha = (ms: number) => { if (!W || !H) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; atual.current(c, W, H, dpr, ms / 1000); };
    const laco = (ms: number) => { raf = 0; if (ms - ultimo > 30) { ultimo = ms; desenha(ms); } if (vis && !parado) raf = requestAnimationFrame(laco); };
    const medir = () => { W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); desenha(parado ? 2300 : performance.now()); };
    pintar.current = () => { if (parado) desenha(2300); };
    const ro = new ResizeObserver(medir), io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(laco); }, { rootMargin: '80px' });
    medir(); ro.observe(cv); io.observe(cv);
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => { pintar.current(); });   // com movimento reduzido, trocar a opção ainda redesenha
  return ref;
}

/** O item de verdade (o mesmo desenho do mapa ao vivo): em destaque ou, com `noLote`, no quintal de uma casa. */
export default function VitrineItem({ slug, nome, opcao, texto, noLote = false }: { slug: string; nome: string; noLote?: boolean } & Escolha) {
  const ref = useCena((c, W, H, dpr, t) => (noLote ? cenaLote : cenaProduto)(c, W, H, dpr, t, slug, { opcao, texto }));
  return <canvas ref={ref} className="lj-tela" role="img" aria-label={noLote ? `${nome} no mapa, junto da casa` : nome} />;
}
