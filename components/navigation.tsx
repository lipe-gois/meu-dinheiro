'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChartNoAxesCombined, CircleUserRound, House, List, Plus, Target } from 'lucide-react';

const links = [
  { label: 'Início', href: '/app', icon: House },
  { label: 'Extrato', href: '/app/movimentacoes', icon: List },
  { label: 'Adicionar', href: '/app/novo', icon: Plus },
  { label: 'Limites', href: '/app/metas', icon: Target },
  { label: 'Relatórios', href: '/app/relatorios', icon: ChartNoAxesCombined },
  { label: 'Perfil', href: '/app/configuracoes', icon: CircleUserRound },
];

export function Navigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return <nav className={mobile ? 'mobile-nav' : undefined} aria-label={mobile ? 'Principal móvel' : 'Principal'}>
    {links.filter(({ label }) => !mobile || label !== 'Relatórios').map(({ label, href, icon: Icon }) => {
      const active = pathname === href || (href !== '/app' && pathname.startsWith(href + '/'));
      return <Link key={href} href={href} className="nav-link" aria-current={active ? 'page' : undefined}>
        <Icon size={19} aria-hidden /><span>{label}</span>
      </Link>;
    })}
  </nav>;
}
