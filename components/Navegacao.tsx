'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ROTAS = [
  { href: '/mundo', nome: 'Mundo ao vivo', vivo: true },
  { href: '/loja', nome: 'Loja' },
  { href: '/central', nome: 'Central' },
  { href: '/meus-itens', nome: 'Meus itens' },
  { href: '/eu', nome: 'Meu perfil' },
];

/** Cabeçalho do site. Na página inicial fica transparente sobre a cena e ganha fundo ao rolar; no celular vira menu. */
export default function Navegacao() {
  const caminho = usePathname() ?? '/';
  const [rolou, setRolou] = useState(false);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const ver = () => setRolou(window.scrollY > 24);
    ver(); window.addEventListener('scroll', ver, { passive: true });
    return () => window.removeEventListener('scroll', ver);
  }, []);
  useEffect(() => setAberto(false), [caminho]);
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [aberto]);

  const classe = ['topo', caminho === '/' && !rolou && !aberto ? 'topo-sobre' : '', aberto ? 'topo-aberto' : ''].filter(Boolean).join(' ');
  return (
    <header className={classe}>
      <Link href="/" className="logo"><span className="logo-planeta" aria-hidden="true" />MARTE ZERO</Link>
      <nav id="menu" aria-label="Principal">
        {ROTAS.map((r) => {
          const aqui = caminho === r.href || caminho.startsWith(`${r.href}/`);
          return (
            <Link key={r.href} href={r.href} aria-current={aqui ? 'page' : undefined} onClick={() => setAberto(false)}>
              {r.vivo && <i className="nav-vivo" aria-hidden="true" />}{r.nome}
            </Link>
          );
        })}
      </nav>
      <Link href="/#criar" className="topo-cta" onClick={() => setAberto(false)}>Criar colono</Link>
      <button type="button" className="topo-menu" aria-expanded={aberto} aria-controls="menu"
              aria-label={aberto ? 'Fechar menu' : 'Abrir menu'} onClick={() => setAberto((a) => !a)}>
        <span /><span />
      </button>
    </header>
  );
}
