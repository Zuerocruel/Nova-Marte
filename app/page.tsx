import CapaAnimada from '@/components/CapaAnimada';
import Cadastro from '@/components/Cadastro';
import CenaPasso from '@/components/CenaPasso';
import Contador from '@/components/Contador';
import FaixaChegadas from '@/components/FaixaChegadas';
import RedesSociais from '@/components/RedesSociais';
import './inicio.css';

const PASSOS = [
  { arte: 'colono', titulo: 'Crie seu colono', texto: 'Nome, nick e seu @. Em um minuto você ganha um personagem com o seu nome.' },
  { arte: 'casa', titulo: 'Ganhe sua casa', texto: 'Seu colono recebe um endereço fixo no mapa da colônia. Procure seu nome no mundo ao vivo.' },
  { arte: 'serie', titulo: 'Apareça na série', texto: 'Os episódios saem no Instagram, TikTok e YouTube. Seu colono pode ser chamado para a cena.' },
] as const;

export default function Home() {
  return (
    <main className="inicio">
      {/* Uma cena só: céu com o título, a colônia no vale e a crista com a chamada e os dados ao vivo.
          data-cena marca onde a colônia se encaixa; data-acena faz o colono da frente se virar e acenar. */}
      <section className="chegada">
        <CapaAnimada />
        <div className="chegada-topo" data-cena="topo">
          <p className="chegada-serie">Série animada · Temporada 1</p>
          <h1><span>Operação</span> Marte Zero</h1>
        </div>
        <div className="chegada-vista" data-cena="vista" aria-hidden="true" />
        <div className="chegada-texto" data-cena="texto">
          <p className="chegada-chamada">Todo seguidor vira um personagem.</p>
          <p className="chegada-sub">Crie seu colono, ganhe uma casa no mapa e entre para a história da colônia.</p>
          <div className="chegada-acoes">
            <a className="btn" href="#criar" data-acena>Criar meu colono</a>
            <a className="btn vidro" href="/mundo">Ver o mundo ao vivo</a>
          </div>
        </div>
        <div className="sinal">
          <div className="sinal-colonos"><Contador /><span>colonos<br />morando aqui</span></div>
          <FaixaChegadas />
          <RedesSociais titulo="Episódio novo todo dia em" compacto />
        </div>
      </section>

      <section className="rota">
        <div className="miolo">
          <h2>Do seu @ para dentro do episódio</h2>
          <ol>
            {PASSOS.map((p, i) => (
              <li key={p.arte}>
                <CenaPasso passo={p.arte} />
                <b aria-hidden="true">{i + 1}</b>
                <div><h3>{p.titulo}</h3><p>{p.texto}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="criar" className="miolo escotilha">
        <div className="escotilha-lado">
          <h2>Criar meu personagem</h2>
          <p>
            Operação Marte Zero é uma série animada onde cada pessoa que entra ganha um personagem
            com casa fixa no mundo.
          </p>
          <ul>
            <li>Casa com seu nome no mapa</li>
            <li>Chance de aparecer nos episódios</li>
            <li>Um cargo na colônia, escolhido por você</li>
            <li>Missões, minigames e moedas na Central</li>
          </ul>
          <p className="mudo">Já tem personagem? <a href="/mundo">Procure seu nome</a>.</p>
        </div>
        <div className="escotilha-painel">
          <Cadastro />
        </div>
      </section>

      <section className="destinos">
        <a className="destino-mundo" href="/mundo">
          <span className="miolo">
            <strong>A colônia está viva agora</strong>
            <span>Veja os colonos trabalhando, encontre sua casa e converse com quem está online.</span>
            <em>Entrar no mundo ao vivo</em>
          </span>
        </a>
        <div className="miolo destinos-linha">
          <a href="/loja"><strong>Entreposto da colônia</strong><span>Itens que aparecem de verdade nos próximos episódios.</span></a>
          <a href="/central"><strong>Central do colono</strong><span>Missões do dia, minigames, ranking e moedas.</span></a>
        </div>
      </section>
    </main>
  );
}
