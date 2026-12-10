'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="conteudo" className="status-page"><div className="card stack"><h1>Algo deu errado</h1><p>Tente carregar a página novamente.</p><button className="button button-primary" onClick={reset}>Tentar novamente</button></div></main>;
}
