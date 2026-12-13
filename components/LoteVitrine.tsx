'use client';
import { useEffect, useRef, useState } from 'react';
import { abrirLoja } from './LojaModal';
import { useCena } from './VitrineItem';
import { arrumarLote, cenaExposicao, type Exposto } from './loja-cenas';

/** Topo da loja: um lote de Marte com os itens à venda montados lado a lado, todos na escala do mapa. Clicar num deles abre a compra. */
export default function LoteVitrine({ itens }: { itens: { slug: string; nome: string; preco: string }[] }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [lote, setLote] = useState<Exposto[]>([]);
  const [aceso, setAceso] = useState<string | null>(null);
  const slugs = itens.map((i) => i.slug), arr = useRef({ W: 0, H: 0, esc: 1, itens: [] as Exposto[] });
  const arrumar = (W: number, H: number) => { if (arr.current.W !== W || arr.current.H !== H) arr.current = { W, H, ...arrumarLote(W, H, slugs) }; return arr.current; };
  const ref = useCena((c, W, H, _dpr, t) => { const a = arrumar(W, H); cenaExposicao(c, W, H, t, a.itens, a.esc, aceso); });
  useEffect(() => {
    const el = caixa.current; if (!el) return;
    const ro = new ResizeObserver(() => setLote(arrumar(el.clientWidth, el.clientHeight).itens));
    ro.observe(el); return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="lj-lote" ref={caixa}>
      <canvas ref={ref} aria-hidden="true" />
      {lote.map((l) => {
        const p = itens.find((i) => i.slug === l.slug);
        return p && (
          <button type="button" key={l.slug} style={{ left: l.x, width: l.larg, height: l.alto }} onClick={() => abrirLoja(l.slug)}
            onPointerEnter={() => setAceso(l.slug)} onPointerLeave={() => setAceso(null)} onFocus={() => setAceso(l.slug)} onBlur={() => setAceso(null)}>
            <span><b>{p.nome}</b>{p.preco}</span>
          </button>
        );
      })}
    </div>
  );
}
