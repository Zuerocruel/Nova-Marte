import { db } from '@/lib/supabase';
import { reais } from '@/lib/texto';
import { PET_MACACO, lerOpcoes } from '@/lib/opcoes';
import { ondeAparece } from '@/lib/vitrine';
import LojaModal from '@/components/LojaModal';
import LoteVitrine from '@/components/LoteVitrine';
import VitrineItem from '@/components/VitrineItem';
import BotaoPersonalizar from '@/components/BotaoPersonalizar';

export const metadata = { title: 'Loja — Operação Marte Zero' };
export const revalidate = 60;

type Produto = {
  slug: string; nome: string; descricao: string | null; preco_centavos: number; tipo: 'pago' | 'gratis';
  opcoes: unknown; pergunta_texto: string | null;
  imagem_url: string | null; episodios: { numero: number; titulo: string } | null;
};

/** Seções da loja: o que vai para a casa, o que é do colono, eventos e grátis. */
const SECOES: { id: string; titulo: string; aba: string; sub: string; teste: (p: Produto) => boolean }[] = [
  { id: 'casa', titulo: 'Para a sua casa', aba: 'Casa', sub: 'Fica no seu lote no mapa ao vivo e aparece nos episódios.',
    teste: (p) => /capsula|foguete|bandeira|outdoor|monumento|comercio|satelite/.test(p.slug) },
  { id: 'colono', titulo: 'Para o seu colono', aba: 'Colono', sub: 'Acompanha você pela colônia.',
    teste: (p) => /pet|rover|destaque/.test(p.slug) },
  { id: 'trajes', titulo: 'Trajes especiais', aba: 'Trajes', sub: 'Seu colono troca de roupa no mapa ao vivo e nos episódios.',
    teste: (p) => /traje/.test(p.slug) },
  { id: 'eventos', titulo: 'Eventos da colônia', aba: 'Eventos', sub: 'Acontecem com todo mundo no próximo episódio.',
    teste: (p) => /evento|furia|festa/.test(p.slug) },
];

export default async function Loja() {
  let produtos: Produto[] = [], macaco = false;
  try {
    const { data } = await db()
      .from('produtos')
      .select('slug, nome, descricao, preco_centavos, tipo, opcoes, pergunta_texto, imagem_url, episodios(numero, titulo)')
      .eq('ativo', true)
      .order('ordem').order('id', { ascending: false });
    const todos = (data ?? []) as unknown as Produto[];
    macaco = todos.some((p) => p.slug === PET_MACACO);
    produtos = todos.filter((p) => p.slug !== PET_MACACO);   // o macaco aparece no cartão do pet
  } catch (e) {
    console.error('loja', e); // sem banco configurado (ex.: build local) → loja vazia
  }
  const trajes = produtos.filter((p) => /traje/.test(p.slug)).length;   // um traje só não merece seção: fica com os itens do colono
  const usados = new Set<string>();
  const grupos = SECOES.map((s) => {
    const lista = produtos.filter((p) => p.tipo !== 'gratis' && !usados.has(p.slug) && (s.teste(p) || (s.id === 'colono' && trajes < 3 && /traje/.test(p.slug))));
    lista.forEach((p) => usados.add(p.slug));
    return { ...s, lista };
  });
  const outros = produtos.filter((p) => p.tipo !== 'gratis' && !usados.has(p.slug));
  if (outros.length) grupos.push({ id: 'mais', titulo: 'Mais da colônia', aba: 'Mais', sub: '', teste: () => true, lista: outros });
  const gratis = produtos.filter((p) => p.tipo === 'gratis');
  if (gratis.length) grupos.push({ id: 'gratis', titulo: 'Grátis para colonos', aba: 'Grátis', sub: 'Presente para quem já é personagem da série.', teste: () => true, lista: gratis });
  const cheios = grupos.filter((g) => g.lista.length);
  const preco = (p: Produto) => (p.tipo === 'gratis' ? 'Grátis' : `${p.slug === 'pet-do-colono' && macaco ? 'a partir de ' : ''}${reais(p.preco_centavos)}`);

  const item = (p: Produto) => {
    const opcoes = lerOpcoes(p.opcoes), poucas = opcoes.length > 1 && opcoes.length <= 6;
    const temEscolha = opcoes.length > 0 || !!p.pergunta_texto || /pet|outdoor/.test(p.slug);
    const variantes = /pet/.test(p.slug) ? ['Cachorro', 'Gato', ...(macaco ? ['Macaco'] : [])] : poucas ? opcoes.map((o) => o.rotulo) : [];
    return (
      <article key={p.slug} id={p.slug} className="lj-item">
        <VitrineItem slug={p.slug} nome={p.nome} />
        <div className="lj-item-texto">
          <p className="lj-onde">{ondeAparece(p.slug).curto}</p>
          <h3>{p.nome}</h3>
          {p.descricao && <p className="lj-desc">{p.descricao}</p>}
          {variantes.length > 0 && <ul className="lj-variantes" aria-label="Versões">{variantes.map((v) => <li key={v}>{v}</li>)}</ul>}
          {p.episodios && <p className="lj-ep">Aparece no ep. {p.episodios.numero}: {p.episodios.titulo}</p>}
          <div className="lj-compra">
            <strong className="lj-preco">{p.tipo !== 'gratis' && preco(p) !== reais(p.preco_centavos) && <small>a partir de</small>}{p.tipo === 'gratis' ? 'Grátis' : reais(p.preco_centavos)}{p.tipo === 'gratis' && <small>1 por pessoa</small>}</strong>
            {p.tipo === 'gratis'
              ? <a className="lj-botao" href={`/resgatar/${p.slug}`}>Resgatar</a>
              : <BotaoPersonalizar slug={p.slug} rotulo={temEscolha ? 'Personalizar' : 'Comprar'} nome={p.nome} />}
          </div>
        </div>
      </article>
    );
  };

  return (
    <main className="lj">
      <header className="lj-topo">
        <div className="lj-titulo">
          <h1>Loja da colônia</h1>
          <p>O que você leva daqui é montado de verdade no mapa ao vivo.</p>
        </div>
        <LoteVitrine itens={produtos.filter((p) => p.tipo !== 'gratis').map((p) => ({ slug: p.slug, nome: p.nome, preco: preco(p) }))} />
      </header>

      {cheios.length > 1 && (
        <nav className="lj-abas" aria-label="Seções da loja">
          <div>{cheios.map((g) => <a key={g.id} href={`#sec-${g.id}`}>{g.aba}<span>{g.lista.length}</span></a>)}</div>
        </nav>
      )}

      <div className="lj-miolo">
        {produtos.length === 0 && <p>Nenhum item à venda agora. Volte depois do próximo episódio.</p>}
        {cheios.map((g) => (
          <section key={g.id} className="lj-secao" aria-labelledby={`sec-${g.id}`}>
            <div className="lj-secao-topo"><h2 id={`sec-${g.id}`}>{g.titulo}</h2>{g.sub && <p>{g.sub}</p>}</div>
            <div className="lj-grade" data-n={g.lista.length} data-resto={g.lista.length % 3} data-quatro={g.lista.length % 4 === 0 || undefined}>{g.lista.map(item)}</div>
          </section>
        ))}

        <section className="lj-regras" aria-labelledby="sec-regras">
          <h2 id="sec-regras">Antes de comprar</h2>
          <dl>
            <div><dt>Pagamento</dt><dd>Pix ou cartão, em ambiente seguro da Cakto. Depois, veja tudo em <a href="/meus-itens">Meus itens</a>.</dd></div>
            <div><dt>Entrega</dt><dd>O item entra no mapa assim que o pagamento é aprovado e aparece no próximo episódio.</dd></div>
            <div><dt>Textos e nomes</dt><dd>Aparecem como você escreveu, mas sem links, telefones ou palavrões. Conteúdo ofensivo, político ou de propaganda é removido sem aviso.</dd></div>
          </dl>
        </section>
      </div>
      <LojaModal semBotao />
    </main>
  );
}
