import type { Metadata } from 'next';
import { ThemeToggle } from '@/components/theme-toggle';
import { FlowButton } from '@/components/ui/flow-button';

export const metadata: Metadata = {
  title: 'Demonstração Flow Button',
  robots: { index: false, follow: false },
};

export default function FlowButtonDemo() {
  return <main className="wrap flex min-h-svh flex-col items-center justify-center gap-6 py-8">
    <h1>Demonstração Flow Button</h1>
    <ThemeToggle showLabel />
    <FlowButton text="Gerar prévia" />
  </main>;
}
