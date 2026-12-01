import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { populacao } from '@/lib/populacao';

/** Contador ao vivo + últimos que chegaram (faixa "acabou de chegar").
 *  populacao = o número que o site mostra (o mesmo dos episódios); total = cadastros no banco (só para o desenho do bairro). */
export async function GET() {
  const [{ count }, { data: ultimos }, pop] = await Promise.all([
    db().from('personagens').select('id', { count: 'estimated', head: true }),
    db().from('v_mundo_publico')
      .select('codigo, nome, handle, pos_x, pos_y, seed')
      .order('codigo', { ascending: false })   // NM + número com zeros: ordem de chegada
      .limit(8),
    populacao(),
  ]);
  return NextResponse.json(
    { total: count ?? 0, populacao: pop.populacao, ultimos: ultimos ?? [] },
    { headers: { 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=30' } },
  );
}
