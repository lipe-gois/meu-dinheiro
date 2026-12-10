import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Meu Dinheiro',
    short_name: 'Meu Dinheiro',
    description: 'Registre suas despesas e receitas, acompanhe seus gastos e defina limites por categoria.',
    lang: 'pt-BR',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    background_color: '#f5f7f2',
    theme_color: '#15120e',
    icons: [
      { src: '/icons/meu-dinheiro-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/meu-dinheiro-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/meu-dinheiro-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
