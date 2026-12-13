import { REDES, type RedeId } from '@/lib/redes';

/** Ícones das redes, cheios e na cor do texto (SVG 24x24). */
function Icone({ id }: { id: RedeId }) {
  const d: Record<RedeId, string> = {
    instagram: 'M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.3-3.500a1.200 1.200 0 1 1 0 2.400 1.200 1.200 0 0 1 0-2.400Z',
    tiktok: 'M12.6 2h3.300c.2 2.300 1.700 4 4.100 4.300v3.300c-1.500 0-2.900-.5-4.100-1.300v7.200c0 4-2.900 6.500-6.100 6.500-3.400 0-6-2.700-6-6 0-3.600 3.100-6.400 6.900-5.900v3.500c-1.800-.5-3.400.7-3.400 2.400 0 1.500 1.200 2.500 2.500 2.500 1.600 0 2.800-1.100 2.800-3V2Z',
    youtube: 'M12 4.500c3.200 0 5.500.1 7.200.3 1.400.2 2.400 1.200 2.600 2.600.2 1.300.3 2.900.3 4.600s-.1 3.300-.3 4.600c-.2 1.400-1.200 2.400-2.600 2.600-1.700.2-4 .3-7.200.3s-5.500-.1-7.200-.3c-1.400-.2-2.400-1.200-2.600-2.600C2 15.300 1.900 13.700 1.900 12s.1-3.300.3-4.600c.2-1.400 1.200-2.400 2.600-2.600 1.700-.2 4-.3 7.200-.3ZM10 8.600v6.800l5.800-3.400L10 8.600Z',
  };
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={d[id]} fill="currentColor" fillRule="evenodd" /></svg>;
}

/** Botões para seguir a série nas três redes. `compacto`: só os ícones (topo do mapa, rodapé apertado). */
export default function RedesSociais({ titulo, compacto = false }: { titulo?: string; compacto?: boolean }) {
  return (
    <div className={compacto ? 'redes redes-compacto' : 'redes'}>
      {titulo && <span className="redes-titulo">{titulo}</span>}
      {REDES.map((r) => (
        <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="rede" style={{ ['--cor' as string]: r.cor }}
           aria-label={`${r.nome} da Operação Marte Zero (${r.arroba})`} title={`${r.nome} · ${r.arroba}`}>
          <Icone id={r.id} />
          {!compacto && <span><b>{r.nome}</b><small>{r.arroba}</small></span>}
        </a>
      ))}
    </div>
  );
}
