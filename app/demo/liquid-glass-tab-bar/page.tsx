import type { Metadata } from 'next';
import { LiquidGlassTabBar } from '@/components/ui/liquid-glass-tab-bar';

export const metadata: Metadata = {
  title: 'Demonstração Liquid Glass Tab Bar',
  robots: { index: false, follow: false },
};

export default function LiquidGlassTabBarDemo() {
  return <LiquidGlassTabBar labels={['Início', 'Análises', 'Conta']} />;
}
