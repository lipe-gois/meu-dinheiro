import { AppDock, MobileAppNavigation } from '@/components/app-dock';
import { ThemeToggle } from '@/components/theme-toggle';
import { Brand } from '@/components/brand';
import { requireProfile } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  await requireProfile();
  return <div className="shell">
    <aside className="sidebar">
      <Brand href="/app" className="dashboard-brand" />
      <AppDock className="dock-sidebar" />
      <ThemeToggle showLabel />
    </aside>
    <header className="mobile-header"><Brand href="/app" className="dashboard-brand" /><ThemeToggle /></header>
    <main id="conteudo" className="workspace" tabIndex={-1}>{children}</main>
    <MobileAppNavigation />
  </div>;
}
