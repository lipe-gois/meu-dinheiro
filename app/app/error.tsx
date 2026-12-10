'use client';

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return <div className="card stack"><h1>Não foi possível carregar</h1><p>Tente novamente em instantes.</p><button className="button button-primary" onClick={reset}>Tentar novamente</button></div>;
}
