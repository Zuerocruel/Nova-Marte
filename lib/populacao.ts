import 'server-only';
import { db } from '@/lib/supabase';
import colonia from '@/fabrica/colonia.json';
import { EM_EXPEDICAO, NO_RESGATE, RESGATE_PARTIU_EP } from '@/lib/expedicao';

/**
 * A população da colônia: UM número só, o mesmo dos episódios (fabrica/episodio.py, dados.populacao):
 *   fundadores + colonos visíveis + andarilhos (entraram pelos comentários, sem cadastro) − quem está na expedição.
 * Todo lugar do site que mostra "quantos colonos" usa esta conta (pedido do dono: antes cada tela tinha um número).
 */
export type Populacao = { populacao: number; fundadores: number; colonos: number; andarilhos: number; na_expedicao: number };

const semArroba = (h: string | null | undefined) => (h ?? '').trim().replace(/^@/, '').toLowerCase();

export async function populacao(): Promise<Populacao> {
  const fora = [...EM_EXPEDICAO];
  const [col, anda, exp, ult] = await Promise.all([
    db().from('personagens').select('id', { count: 'exact', head: true }).eq('oculto', false),
    db().from('andarilhos').select('handle').is('personagem_codigo', null).limit(1000),
    fora.length ? db().from('personagens').select('codigo').in('codigo', fora).eq('oculto', false) : Promise.resolve({ data: [] }),
    db().from('episodios').select('numero').order('numero', { ascending: false }).limit(1),
  ]);
  // no dia da saída o vídeo ainda conta a equipe do resgate; do episódio seguinte em diante, não (igual à fábrica)
  const resgateFora = Number(ult.data?.[0]?.numero ?? 0) > RESGATE_PARTIU_EP;
  // andarilho que já tem colono com o mesmo @ não conta duas vezes (igual à fábrica)
  let andarilhos = 0;
  const handles = anda.error ? [] : [...new Set((anda.data ?? []).map((a) => semArroba(a.handle)).filter((h) => h && !(resgateFora && NO_RESGATE.has(h))))];
  if (handles.length) {
    const variantes = handles.flatMap((h) => [h, '@' + h]);
    const ja = await db().from('personagens').select('handle').in('handle', variantes);
    const colonos = new Set((ja.data ?? []).map((p) => semArroba(p.handle)));
    andarilhos = handles.filter((h) => !colonos.has(h)).length;
  }
  const fundadores = colonia.fundadores.length, colonos = col.count ?? 0, na_expedicao = (exp.data ?? []).length;
  return { populacao: Math.max(0, fundadores + colonos + andarilhos - na_expedicao), fundadores, colonos, andarilhos, na_expedicao };
}
