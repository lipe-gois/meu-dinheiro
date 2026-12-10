import Image from 'next/image';
import Link from 'next/link';
import { AppDock } from '@/components/app-dock';
import { ThemeToggle } from '@/components/theme-toggle';
import { requireProfile } from '@/lib/auth/session';
import dashboardLogo from './meu-dinheiro-logo.png';

export const dynamic = 'force-dynamic';

function DashboardBrand() {
  return (
    <Link href="/app" className="dashboard-brand">
      <Image
        src={dashboardLogo}
        alt="Meu Dinheiro"
        className="dashboard-brand-image"
        sizes="(max-width: 690px) 184px, (max-width: 940px) 160px, 209px"
        loading="eager"
      />
    </Link>
  );
}

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  await requireProfile();
  return <div className="shell">
    <aside className="sidebar">
      <DashboardBrand />
      <AppDock className="dock-sidebar" />
      <ThemeToggle showLabel />
    </aside>
    <header className="mobile-header"><DashboardBrand /><ThemeToggle /></header>
    <main id="conteudo" className="workspace" tabIndex={-1}>{children}</main>
    <AppDock className="dock-mobile" />
  </div>;
}
