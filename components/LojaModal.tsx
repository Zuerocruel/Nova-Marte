'use client';

import { useEffect, useRef, useState } from 'react';
import { PET_MACACO, type Opcao } from '@/lib/opcoes';
import { ondeAparece, temLote } from '@/lib/vitrine';
import VitrineItem from './VitrineItem';

/**
 * Botão chamativo "Comprar para a colônia" do Mundo ao vivo + pop-up centralizado.
 * 1º passo: a vitrine (todos os itens e eventos). Ao clicar num item, abre o formulário DELE: opção (qual
 * evento, bandeira/satélite/festa…) e texto (outdoor, cores da bandeira), com prévia ao vivo do outdoor.
 * "Pagar" vai para /comprar/<slug>?opcao=…&texto=… (registra o clique e abre o checkout da Cakto).
 * Nada aparece na colônia antes do pagamento aprovado: a prévia do outdoor existe só aqui, no pop-up.
 * Pet: cachorro e gato são opções do "pet-do-colono"; o macaco é o produto "pet-macaco" (mais caro, bicho exótico),
 * escolhido no mesmo cartão. A página /loja abre este pop-up direto num item (evento "loja:abrir").
 */
export function abrirLoja(slug?: string) { window.dispatchEvent(new CustomEvent('loja:abrir', { detail: { slug } })); }
type Produto = {
  slug: string; nome: string; descricao: string | null; preco_centavos: number; tipo: 'pago' | 'gratis';
  opcoes: Opcao[]; pergunta_texto: string | null; imagem_url: string | null;
};

const reais = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const LIMITE_TEXTO: Record<string, number> = { 'outdoor-holografico': 40 };
const TEXTO_OBRIGATORIO = new Set(['outdoor-holografico']);

export default function LojaModal({ semBotao = false }: { semBotao?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [produtos, setProdutos] = useState<Produto[] | null>(null);
  const [item, setItem] = useState<Produto | null>(null);
  const [opcao, setOpcao] = useState('');
  const [texto, setTexto] = useState('');
  const [noLote, setNoLote] = useState(false);   // prévia: o item de perto ou montado no mapa
  const caixa = useRef<HTMLDivElement>(null);
  const [pedido, setPedido] = useState<string | null>(null);   // slug pedido pela /loja antes da lista chegar

  useEffect(() => {   // a página /loja abre o pop-up direto num item
    const abrir = (e: Event) => { setAberto(true); setPedido((e as CustomEvent<{ slug?: string }>).detail?.slug ?? null); };
    window.addEventListener('loja:abrir', abrir);
    return () => window.removeEventListener('loja:abrir', abrir);
  }, []);
  useEffect(() => {   // /loja#item (volta do /comprar sem opção escolhida) abre o item
    const slug = decodeURIComponent(window.location.hash.slice(1));
    if (semBotao && slug && !slug.startsWith('sec-')) { setAberto(true); setPedido(slug); }
  }, [semBotao]);
  useEffect(() => {
    if (!pedido || !produtos) return;
    const p = produtos.find((x) => x.slug === pedido);
    if (p) escolher(p); else if (semBotao) fechar();
    setPedido(null);
  }, [pedido, produtos]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!aberto || produtos) return;
    fetch('/api/produtos').then((r) => r.json()).then((j) => setProdutos(j.produtos ?? [])).catch(() => setProdutos([]));
  }, [aberto, produtos]);

  useEffect(() => {   // Esc fecha; a página de trás não rola com o pop-up aberto
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', tecla);
    const antes = document.body.style.overflow, quem = document.activeElement as HTMLElement | null;
    caixa.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = antes; quem?.focus?.({ preventScroll: true }); };
  }, [aberto]);

  useEffect(() => {   // botão "voltar" do celular fecha o pop-up em vez de sair da página
    if (!aberto) return;
    window.history.pushState({ ...window.history.state, loja: true }, '');
    const voltou = () => limpar();
    window.addEventListener('popstate', voltou);
    return () => window.removeEventListener('popstate', voltou);
  }, [aberto]);

  function limpar() { setAberto(false); setItem(null); setPedido(null); }
  function fechar() { if (window.history.state?.loja) window.history.back(); else limpar(); }
  function escolher(p: Produto) {
    setItem(p); setOpcao(''); setTexto(''); setNoLote(false);
    caixa.current?.scrollTo({ top: 0 });
  }

  // pet: a espécie escolhida decide o produto (macaco = produto próprio, preço próprio)
  const macaco = produtos?.find((p) => p.slug === PET_MACACO) ?? null;
  const ehPet = item?.slug === 'pet-do-colono';
  const comprando = ehPet && opcao === 'macaco' && macaco ? macaco : item;
  const opcoesPet: Opcao[] = ehPet ? [...(item?.opcoes ?? []), { valor: 'macaco', rotulo: 'Macaco' }] : [];
  const limite = item ? LIMITE_TEXTO[item.slug] ?? 120 : 120;
  // o outdoor sempre pede o texto (a pergunta também vem do banco: migração 010)
  const pergunta = item ? item.pergunta_texto ?? (TEXTO_OBRIGATORIO.has(item.slug) ? 'Texto do outdoor (até 40 letras)' : null) : null;
  const faltaOpcao = !!item && item.opcoes.length > 0 && !opcao;
  const faltaTexto = !!item && TEXTO_OBRIGATORIO.has(item.slug) && !texto.trim();
  const destino = item && comprando
    ? comprando.tipo === 'gratis'
      ? `/resgatar/${comprando.slug}`
      : comprando.slug === PET_MACACO
        ? `/comprar/${PET_MACACO}`
        : `/comprar/${comprando.slug}?${new URLSearchParams({ ...(opcao ? { opcao } : {}), ...(texto.trim() ? { texto: texto.trim() } : {}) })}`
    : '#';

  return (
    <>
      {!semBotao && (
        <button type="button" className="btn-comprar-vivo" onClick={() => setAberto(true)}>
          Comprar para a colônia
          <small>cápsula · foguete · rover · pet · outdoor · eventos</small>
        </button>
      )}

      {aberto && (
        <div className="lj-fundo" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
          <div className="lj-caixa" role="dialog" aria-modal="true" aria-label={item ? item.nome : 'Comprar para a colônia'} ref={caixa} tabIndex={-1}>
            <button type="button" className="lj-fechar" aria-label="Fechar" onClick={fechar}>×</button>

            {!item ? (pedido ? <div className="lj-lista"><p>Carregando…</p></div> : (
              <div className="lj-lista">
                <h2>Loja da colônia</h2>
                <p>Escolha um item para ver de perto e montar no seu lote.</p>
                {!produtos && <p>Carregando…</p>}
                <div>
                  {produtos?.filter((p) => p.slug !== PET_MACACO).map((p) => (
                    <button type="button" key={p.slug} onClick={() => escolher(p)}>
                      <VitrineItem slug={p.slug} nome="" />
                      <b>{p.nome}</b>
                      <span className="lj-preco">{p.tipo === 'gratis' ? 'Grátis' : reais(p.preco_centavos)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )) : (
              <form className="lj-ficha" onSubmit={(e) => { e.preventDefault(); if (!faltaOpcao && !faltaTexto) window.location.href = destino; }}>
                <div className="lj-mostra">
                  <VitrineItem slug={item.slug} nome={item.nome} opcao={opcao || undefined} texto={texto} noLote={noLote} />
                  {temLote(item.slug) && (
                    <div className="lj-visao" role="group" aria-label="Como ver o item">
                      <button type="button" aria-pressed={!noLote} onClick={() => setNoLote(false)}>De perto</button>
                      <button type="button" aria-pressed={noLote} onClick={() => setNoLote(true)}>No mapa</button>
                    </div>
                  )}
                </div>
                <div className="lj-dados">
                  <button type="button" className="lj-voltar" onClick={() => setItem(null)}>← Todos os itens</button>
                  <h2>{item.nome}</h2>
                  {item.descricao && <p>{item.descricao}</p>}
                  <p className="lj-onde">{ondeAparece(item.slug).onde}</p>

                  {ehPet && (
                    <>
                      <div className="lj-rotulo" id="lj-opcao">Qual bicho?</div>
                      <div className="lj-opcoes" role="radiogroup" aria-labelledby="lj-opcao">
                        {opcoesPet.map((o) => {
                          const indisponivel = o.valor === 'macaco' && !macaco;
                          const preco = o.valor === 'macaco' ? (macaco?.preco_centavos ?? 800) : item.preco_centavos;
                          return (
                            <button type="button" key={o.valor} role="radio" aria-checked={opcao === o.valor} disabled={indisponivel} onClick={() => setOpcao(o.valor)}>
                              {o.rotulo.replace(/^\p{Extended_Pictographic}\s*/u, '')}<small>{indisponivel ? 'em breve' : reais(preco)}{o.valor === 'macaco' ? ' · exótico' : ''}</small>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                  {!ehPet && item.opcoes.length > 0 && (
                    item.opcoes.length > 12 ? (   // muitas opções (ex.: ~200 países da bandeira): lista suspensa
                      <>
                        <label htmlFor="modal-opcao">{item.slug === 'bandeira' ? 'Qual bandeira?' : 'Escolha:'}</label>
                        <select id="modal-opcao" value={opcao} onChange={(e) => setOpcao(e.target.value)} required>
                          <option value="">Escolha…</option>
                          {item.opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
                        </select>
                      </>
                    ) : (
                      <>
                        <div className="lj-rotulo" id="lj-opcao">{item.slug === 'eventos-furia-marte' ? 'Qual evento?' : item.slug === 'capsula-habitacional' ? 'Qual cápsula?' : 'Escolha:'}</div>
                        <div className="lj-opcoes" role="radiogroup" aria-labelledby="lj-opcao">
                          {item.opcoes.map((o) => (
                            <button type="button" key={o.valor} role="radio" aria-checked={opcao === o.valor} onClick={() => setOpcao(o.valor)}>{o.rotulo}</button>
                          ))}
                        </div>
                      </>
                    )
                  )}

                  {pergunta && (
                    <>
                      <label htmlFor="modal-texto">{pergunta}</label>
                      <input id="modal-texto" value={texto} maxLength={limite} onChange={(e) => setTexto(e.target.value)} autoComplete="off"
                        placeholder={item.slug === 'outdoor-holografico' ? 'Ex.: ALÔ MARTE! SOU EU' : ''} required={TEXTO_OBRIGATORIO.has(item.slug)} />
                      <div className="lj-conta">{texto.length}/{limite}</div>
                    </>
                  )}

                  <div className="lj-pagar">
                    <strong className="lj-preco">{item.tipo === 'gratis' ? 'Grátis' : reais((comprando ?? item).preco_centavos)}</strong>
                    <button className="btn" disabled={faltaOpcao || faltaTexto}>
                      {item.tipo === 'gratis' ? 'Resgatar' : faltaOpcao ? 'Escolha uma opção' : faltaTexto ? 'Escreva o texto' : 'Ir para o pagamento'}
                    </button>
                  </div>
                  <p className="lj-aviso">{item.tipo === 'gratis' ? 'Quem já é personagem resgata grátis. Vale 1 por pessoa.' : 'Pagamento seguro pela Cakto (Pix ou cartão). O item aparece depois que o pagamento for aprovado.'}</p>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
