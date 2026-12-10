import { termsVersion } from '@/lib/validation/forms';
import { shortDate } from '@/lib/finance/dates';

export const metadata = { title: 'Termos de uso' };

export default function Terms() {
  return <main id="conteudo" className="wrap card stack legal">
    <h1>Termos de uso</h1>
    <p>Versão de {shortDate(termsVersion)} para o piloto do Meu Dinheiro.</p>
    <h2>Uso da ferramenta</h2>
    <p>O Meu Dinheiro organiza os registros que você informa. Os totais dependem desses registros e servem para controle pessoal. O aplicativo não realiza pagamentos, consulta contas bancárias nem oferece aconselhamento financeiro individual.</p>
    <h2>Sua conta</h2>
    <p>Use um e-mail ao qual você tenha acesso e mantenha sua senha em segurança. Revise os campos antes de confirmar lançamentos por descrição. Você pode editar registros, exportar os dados e excluir a conta em Perfil.</p>
    <h2>Disponibilidade</h2>
    <p>Esta versão é destinada a testes controlados. O lançamento comercial e as condições de participação de adolescentes dependem de revisão jurídica.</p>
  </main>;
}
