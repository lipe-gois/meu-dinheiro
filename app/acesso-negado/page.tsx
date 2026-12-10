import Link from 'next/link';

export default function AccessDenied() {
  return <main id="conteudo" className="status-page"><div className="card stack"><h1>Acesso negado</h1><p>Entre com sua conta para abrir o app.</p><Link className="button button-primary" href="/login">Entrar</Link></div></main>;
}
