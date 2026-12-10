import Link from 'next/link';

export function Brand({ href = '/', className = '' }: { href?: string; className?: string }) {
  return <Link href={href} className={'brand ' + className} aria-label="Meu Dinheiro">
    <svg className="brand-mark" viewBox="0 0 100 72" role="img" aria-label="md" xmlns="http://www.w3.org/2000/svg">
      <text x="50%" y="57" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="65" fontWeight="800" letterSpacing="-8">md</text>
    </svg>
  </Link>;
}
