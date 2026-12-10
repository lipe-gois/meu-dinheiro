import Link from 'next/link';

export default function WorkspaceNotFound() {
  return <section className="card stack narrow">
    <h1>Página não encontrada</h1>
    <p>Confira o endereço ou volte ao seu extrato.</p>
    <Link className="button button-primary" href="/app/movimentacoes">Voltar ao extrato</Link>
  </section>;
}
