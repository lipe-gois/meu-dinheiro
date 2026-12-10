import Link from 'next/link';
import { Wallet } from 'lucide-react';

export function Brand({ href = '/' }: { href?: string }) {
  return <Link href={href} className="brand">
    <span className="brand-icon"><Wallet size={19} aria-hidden /></span>
    <span>Meu Dinheiro<span className="brand-dot">.</span></span>
  </Link>;
}
