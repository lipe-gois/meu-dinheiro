'use client';

import { usePathname, useRouter } from 'next/navigation';
import {
  ChartNoAxesCombined,
  CircleUserRound,
  House,
  List,
  Plus,
  Target,
} from 'lucide-react';
import { Dock } from '@/components/ui/dock-two';
import { TabBar } from '@/components/ui/xevrion-tab-bar';

const links = [
  { label: 'Início', href: '/app', icon: House },
  { label: 'Extrato', href: '/app/movimentacoes', icon: List },
  { label: 'Adicionar', href: '/app/novo', icon: Plus },
  { label: 'Limites', href: '/app/metas', icon: Target },
  { label: 'Relatórios', href: '/app/relatorios', icon: ChartNoAxesCombined },
  { label: 'Perfil', href: '/app/configuracoes', icon: CircleUserRound },
];

export function AppDock({ className }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const items = links.map(({ label, href, icon }) => ({
    label,
    icon,
    active: pathname === href || (href !== '/app' && pathname.startsWith(`${href}/`)),
    onClick: () => router.push(href),
  }));

  return <Dock items={items} className={className} />;
}

export function MobileAppNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const items = links.map(({ label, href, icon: Icon }) => ({
    id: href,
    label,
    icon: <Icon size={21} strokeWidth={1.8} />,
  }));
  const selected = links.find(({ href }) => pathname === href || (href !== '/app' && pathname.startsWith(`${href}/`)))?.href ?? '/app';

  return (
    <nav className="dock-mobile" aria-label="Navegação principal móvel">
      <TabBar
        idBase="app-mobile-navigation"
        label="Navegação principal"
        items={items}
        value={selected}
        onChange={(href) => router.push(href)}
      />
    </nav>
  );
}
