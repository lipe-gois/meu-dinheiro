import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/action-form';
import { ProfileFields } from '@/components/profile-fields';
import { getProfile, requireSession } from '@/lib/auth/session';
import { saveProfile } from '@/app/finance-actions';

export const metadata = { title: 'Prepare sua conta' };
export const dynamic = 'force-dynamic';

export default async function Onboarding() {
  const { db, user } = await requireSession();
  if (await getProfile(db, user.id)) redirect('/app');
  return <main id="conteudo" className="auth-main"><div className="card auth-card stack">
    <h1>Prepare sua conta</h1>
    <p>Escolha como quer ser chamado e ajuste suas preferências.</p>
    <ActionForm action={saveProfile.bind(null, true)} label="Começar">
      <ProfileFields />
      <label className="row small"><input type="checkbox" name="terms" required /> <span>Li e aceito os <Link className="text-link" href="/termos" target="_blank">termos de uso</Link> e li a <Link className="text-link" href="/privacidade" target="_blank">política de privacidade</Link>.</span></label>
    </ActionForm>
  </div></main>;
}
