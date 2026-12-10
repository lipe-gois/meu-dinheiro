import type { Metadata } from 'next';
import { ThemeToggle } from '@/components/theme-toggle';
import { LiquidMetalButton } from '@/components/ui/liquid-metal-button';

export const metadata: Metadata = {
  title: 'Demonstração Liquid Metal',
  robots: { index: false, follow: false },
};

export default function LiquidMetalButtonDemo() {
  return <main className="wrap flex min-h-svh flex-col items-center justify-center gap-6 py-8">
    <h1>Demonstração Liquid Metal</h1>
    <ThemeToggle showLabel />
    <div className="flex flex-wrap items-center justify-center gap-3">
      <LiquidMetalButton label="Salvar lançamento" />
      <LiquidMetalButton label="Exemplo com ícone" viewMode="icon" />
    </div>
  </main>;
}
