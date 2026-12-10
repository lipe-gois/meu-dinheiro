import type { Metadata, Viewport } from 'next';
import { ServiceWorkerRegistration } from '@/components/service-worker-registration';
import { appOrigin } from '@/lib/auth/origin';
import { themeStartupScript } from '@/lib/theme';
import './globals.css';

const name = 'Meu Dinheiro';
const description = 'Entenda para onde seu dinheiro vai em menos de um minuto por dia.';
const shareImage = {
  url: '/capa-meu-dinheiro.jpg',
  width: 1200,
  height: 630,
  alt: 'Meu Dinheiro. Entenda para onde seu dinheiro vai.',
};

export const metadata: Metadata = {
  metadataBase: new URL(appOrigin()),
  applicationName: name,
  title: { default: name, template: '%s | Meu Dinheiro' },
  description,
  appleWebApp: { capable: true, title: name, statusBarStyle: 'default' },
  openGraph: { title: name, description, url: '/', siteName: name, locale: 'pt_BR', type: 'website', images: [shareImage] },
  twitter: { card: 'summary_large_image', title: name, description, images: [shareImage] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f5f7f2',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: themeStartupScript }} />
    </head>
    <body>
    <ServiceWorkerRegistration />
    <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
    {children}
  </body></html>;
}
