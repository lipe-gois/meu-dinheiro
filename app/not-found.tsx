import Link from 'next/link';

export default function NotFound() {
  return <main id="conteudo" className="status-page"><div className="card stack"><h1>Página não encontrada</h1><p>Confira o endereço ou volte para a página inicial.</p><Link className="button button-primary" href="/">Ir para o início</Link></div></main>;
}
