import type { Metadata, Viewport } from 'next';
import RedesSociais from '@/components/RedesSociais';
import { Inter, Rajdhani } from 'next/font/google';
import BloqueioInspecao from '@/components/BloqueioInspecao';
import Entrada from '@/components/Entrada';
import Navegacao from '@/components/Navegacao';
import './globals.css';
import './loja.css';

// tema novo (13/12/2026): títulos em Rajdhani, texto em Inter (as variáveis mantêm os nomes antigos)
const pixel = Rajdhani({ weight: ['600', '700'], subsets: ['latin'], variable: '--font-pixel', display: 'swap' });
const terminal = Inter({ subsets: ['latin'], variable: '--font-terminal', display: 'swap' });

export const metadata: Metadata = {
  title: 'Operação Marte Zero — vire um personagem',
  description: 'Cada seguidor vira um personagem na colônia. Cadastre-se e encontre você no mundo.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  openGraph: { title: 'Operação Marte Zero', description: 'Cada seguidor vira um personagem.' },
};

export const viewport: Viewport = { themeColor: '#121419', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${pixel.variable} ${terminal.variable}`}>
      <body>
        <BloqueioInspecao />
        <Entrada />
        <Navegacao />
        {children}
        <footer className="rodape">
          <p className="rodape-logo">OPERAÇÃO MARTE ZERO</p>
          <p>A colônia cresce a cada seguidor. Siga a série e venha morar em Marte.</p>
          <RedesSociais titulo="Siga a colônia" />
          <p className="rodape-links">Pagamento via Pix · Entrega no próximo episódio da série</p>
        </footer>
      </body>
    </html>
  );
}
