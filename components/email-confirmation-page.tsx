import Link from 'next/link';
import { Clock3, MailCheck, ShieldCheck } from 'lucide-react';
import { confirmRegistration, resendRegistrationCode } from '@/app/(public)/auth-actions';
import { ActionForm } from '@/components/action-form';
import { Brand } from '@/components/brand';

export function EmailConfirmationPage({ email }: { email: string }) {
  return <main id="conteudo" className="email-confirmation-main">
    <div className="email-confirmation-wrap">
      <header className="email-confirmation-header"><Brand /></header>
      <section className="card email-confirmation-card" aria-labelledby="confirm-title">
        <div className="confirmation-progress" aria-label="Etapa 2 de 2">
          <span className="confirmation-progress-line"><span /></span>
          <span>Etapa 2 de 2</span>
        </div>
        <div className="confirmation-icon"><MailCheck size={29} strokeWidth={1.8} aria-hidden /></div>
        <p className="confirmation-kicker">SÓ MAIS UM PASSO</p>
        <h1 id="confirm-title">Confirme seu e-mail</h1>
        <p className="confirmation-copy">Enviamos um código para o endereço abaixo. Digite os seis números para proteger sua conta.</p>
        <div className="confirmation-email"><span>E-mail de cadastro</span><strong>{email}</strong></div>
        <ActionForm action={confirmRegistration} label="Confirmar e continuar">
          <input type="hidden" name="email" value={email} />
          <label className="field confirmation-code-label" htmlFor="confirmation-code">Código de confirmação</label>
          <input id="confirmation-code" className="confirmation-code-input" type="text" name="code" inputMode="numeric"
            pattern="[0-9]{6}" minLength={6} maxLength={6} autoComplete="one-time-code" aria-describedby="confirmation-code-help" required />
          <small id="confirmation-code-help" className="confirmation-code-help"><Clock3 size={14} aria-hidden /> Use o código assim que receber. Se expirar, peça outro.</small>
        </ActionForm>
        <ActionForm action={resendRegistrationCode} label="Reenviar código" className="button-secondary">
          <input type="hidden" name="email" value={email} />
        </ActionForm>
        <div className="confirmation-safe-note"><ShieldCheck size={17} aria-hidden /><span>Seus dados ficam protegidos. Nunca compartilhe este código.</span></div>
        <Link className="text-link confirmation-back" href="/cadastro">Voltar ao cadastro para pedir outro código</Link>
      </section>
      <p className="confirmation-footer">Uma forma mais clara de cuidar do seu dinheiro.</p>
    </div>
  </main>;
}
