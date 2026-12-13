'use client';
import ColonoNovo from './ColonoNovo';

/** Boneco do colono em tamanho grande, no estilo novo (arte final enviada, se houver; senão o astronauta nas cores do cadastro). */
export default function AvatarGrande({ seed, url, tamanho = 144, traje }: { seed: number; url: string | null; tamanho?: number; traje?: { corpo?: string; calca?: string } | null }) {
  const estilo = { width: tamanho, height: tamanho, borderRadius: 'var(--raio)', border: '1px solid var(--linha)', boxShadow: 'var(--sombra-p)', background: 'var(--ceu)', objectFit: 'cover' as const };
  return url
    ? <img src={url} alt="" width={tamanho} height={tamanho} style={estilo} /> // eslint-disable-line @next/next/no-img-element
    : <div style={{ ...estilo, overflow: 'hidden' }}><ColonoNovo seed={seed} tamanho={tamanho} traje={traje} animado /></div>;
}
