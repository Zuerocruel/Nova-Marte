/** Onde cada item da loja aparece no universo (texto da loja e do pop-up de compra). */
export function ondeAparece(slug: string): { curto: string; onde: string } {
  if (/evento|furia/.test(slug)) return { curto: 'Próximo episódio', onde: 'A colônia inteira enfrenta o evento no próximo episódio.' };
  if (/destaque/.test(slug)) return { curto: 'Próximo episódio', onde: 'Seu colono ganha a cena no próximo episódio.' };
  if (/pet/.test(slug)) return { curto: 'Anda com você', onde: 'Mora no seu quintal e segue seu colono pelo mapa ao vivo.' };
  if (/rover/.test(slug)) return { curto: 'Anda com você', onde: 'Fica estacionado na sua casa e leva seu colono pelo mapa ao vivo.' };
  if (/traje/.test(slug)) return { curto: 'Anda com você', onde: 'Seu colono passa a vestir o traje no mapa ao vivo.' };
  if (/capsula-habitacional/.test(slug)) return { curto: 'Sua nova casa', onde: 'Sua casa muda para a Vila das Cápsulas, no mapa ao vivo.' };
  if (/cratera/.test(slug)) return { curto: 'No mapa', onde: 'Uma cratera do mapa ao vivo ganha o nome que você escolher.' };
  return { curto: 'No seu lote', onde: 'Fica montado ao lado da sua casa, no mapa ao vivo.' };
}
/** Itens que são um lugar ou objeto no mapa têm a visão "No mapa"; eventos e destaque só existem no episódio. */
export const temLote = (slug: string) => !/evento|furia|destaque/.test(slug);
