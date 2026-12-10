import Link from 'next/link';
import { MailCheck } from 'lucide-react';
import { ActionForm } from '@/components/action-form';
import { resendConfirmation } from '@/app/(public)/auth-actions';

export const metadata = { title: 'Confirme seu e-mail' };

export default function ConfirmEmailPage() {
  return <main id="conteudo" className="auth-main">
    <section className="card auth-card stack" aria-labelledby="confirm-email-title">
      <div className="stack">
        <span className="confirm-email-icon" aria-hidden="true"><MailCheck size={28} strokeWidth={1.7} /></span>
        <h1 id="confirm-email-title">Confira seu e-mail</h1>
        <p>Enviamos um link para confirmar sua conta. Abra a mensagem e toque em “Confirmar meu e-mail” para continuar.</p>
      </div>
      <div className="stack">
        <h2 className="confirm-email-subtitle">Não recebeu a mensagem?</h2>
        <ActionForm action={resendConfirmation} label="Reenviar e-mail">
          <label className="field">E-mail da conta<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
        </ActionForm>
      </div>
      <Link className="text-link small" href="/login">Voltar para entrar</Link>
    </section>
  </main>;
}
