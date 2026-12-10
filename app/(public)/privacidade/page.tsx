export const metadata = { title: 'Privacidade' };

export default function Privacy() {
  return <main id="conteudo" className="wrap card stack legal">
    <h1>Privacidade</h1>
    <p>Esta política descreve o tratamento de dados no piloto do Meu Dinheiro.</p>
    <h2>Dados usados</h2>
    <p>O e-mail permite criar, proteger e recuperar a conta. Seu nome de exibição, preferências, movimentações e metas ficam associados à sua conta para personalizar o aplicativo e calcular seus totais.</p>
    <h2>Texto e acesso aos dados</h2>
    <p>O processamento do texto de um lançamento ocorre no servidor do aplicativo por regras de interpretação. A descrição revisada é gravada quando você confirma o lançamento. A autenticação e o banco de dados são fornecidos pelo Supabase. A hospedagem de uma futura publicação está prevista na Vercel.</p>
    <h2>Exportação e exclusão</h2>
    <p>Você pode baixar suas movimentações em CSV e solicitar a exclusão definitiva da conta em Perfil. A exclusão remove os dados ativos da conta. Cópias de segurança e obrigações aplicáveis podem afetar os prazos de descarte.</p>
  </main>;
}
