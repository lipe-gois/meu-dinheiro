import Link from 'next/link';
import { Download, LogOut } from 'lucide-react';
import { logout } from '@/app/(public)/auth-actions';
import { deleteAccount, saveProfile } from '@/app/finance-actions';
import { ActionForm } from '@/components/action-form';
import { PageHeading } from '@/components/finance-ui';
import { ProfileFields } from '@/components/profile-fields';
import { requireProfile } from '@/lib/auth/session';

export const metadata = { title: 'Perfil' };

export default async function Settings() {
  const { user, profile } = await requireProfile();

  return <div className="page-stack narrow">
    <PageHeading title="Perfil" copy="Gerencie suas preferências e seus dados.">
      <form action={logout}><button className="button button-outline"><LogOut size={17} aria-hidden /> Sair</button></form>
    </PageHeading>
    <section className="card stack">
      <h2>Preferências</h2>
      <p className="small">Conta: <span style={{ overflowWrap: 'anywhere' }}>{user.email}</span></p>
      <ActionForm action={saveProfile.bind(null, false)} label="Salvar preferências"><ProfileFields profile={profile} /></ActionForm>
    </section>
    <section className="card stack">
      <h2>Dados e privacidade</h2>
      <p>Baixe uma cópia de suas movimentações para abrir em uma planilha.</p>
      <a className="button button-outline" href="/api/export.csv" download><Download size={17} aria-hidden /> Exportar CSV</a>
      <div className="row flex-wrap"><Link className="text-link" href="/privacidade">Política de privacidade</Link><Link className="text-link" href="/termos">Termos de uso</Link></div>
    </section>
    <section className="card stack">
      <h2>Excluir conta e dados</h2>
      <p>A exclusão remove seu acesso, perfil, movimentações e metas. A ação é definitiva.</p>
      <details><summary className="text-link" style={{ cursor: 'pointer', minHeight: 44 }}>Solicitar exclusão da conta</summary>
        <ActionForm action={deleteAccount} label="Excluir minha conta" className="button-danger">
          <label className="field">Digite EXCLUIR para confirmar<input name="confirmation" autoComplete="off" maxLength={20} required /></label>
          <label className="field">Senha atual<input name="password" type="password" autoComplete="current-password" maxLength={72} required /></label>
        </ActionForm>
      </details>
    </section>
  </div>;
}
