'use client';
import { abrirLoja } from './LojaModal';

/** Botão do cartão da /loja: abre o pop-up de compra já no item. A área de clique cobre o cartão inteiro (CSS .lj-botao::after). */
export default function BotaoPersonalizar({ slug, rotulo, nome }: { slug: string; rotulo: string; nome: string }) {
  return <button type="button" className="lj-botao" aria-label={`${rotulo}: ${nome}`} onClick={() => abrirLoja(slug)}>{rotulo}</button>;
}
