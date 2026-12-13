'use client';
import { useState } from 'react';

/** Ícone do item no estilo novo: a mesma imagem da loja (public/itens/<slug>.png); sem imagem, um selo simples. */
export default function IconeItem({ slug }: { slug: string }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return <div className="sem-img" style={{ display: 'grid', placeItems: 'center', fontSize: 40, borderRadius: 'var(--raio-p)' }} aria-hidden>📦</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="sem-img" src={`/itens/${slug}.png`} alt="" onError={() => setFalhou(true)} />;
}
