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
