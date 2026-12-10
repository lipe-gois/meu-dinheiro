import Link from 'next/link';
import { Brand } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <>
    <header className="public-header wrap"><Brand /><ThemeToggle /></header>
    {children}
    <footer className="public-footer wrap"><Brand /><nav aria-label="Informações"><a href="mailto:dinheiromeu946@gmail.com">dinheiromeu946@gmail.com</a><Link href="/privacidade">Privacidade</Link><Link href="/termos">Termos de uso</Link></nav></footer>
  </>;
}
