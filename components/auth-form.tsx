import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { PasswordField } from '@/components/password-field';
import { login, recover, register, resetPassword } from '@/app/(public)/auth-actions';

const modes = {
  login: { title: 'Entrar', copy: 'Acesse sua conta para acompanhar suas movimentações.', label: 'Entrar', action: login },
  register: { title: 'Criar conta', copy: 'Comece a acompanhar o que entra e sai do seu bolso.', label: 'Criar conta', action: register },
  recovery: { title: 'Recuperar senha', copy: 'Informe o e-mail da conta para receber um link de recuperação.', label: 'Enviar link', action: recover },
  reset: { title: 'Redefinir senha', copy: 'Escolha uma nova senha para acessar sua conta.', label: 'Salvar nova senha', action: resetPassword },
};

export function AuthForm({ mode, notice }: { mode: keyof typeof modes; notice?: string }) {
  const { title, copy, action, label } = modes[mode];
  return <main id="conteudo" className="auth-main">
    <div className="card auth-card stack">
      <div className="stack"><h1>{title}</h1><p>{copy}</p></div>
      {notice && <p className="notice" role="status">{notice}</p>}
      <ActionForm action={action} label={label}>
        {mode !== 'reset' && <label className="field">E-mail<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>}
        {mode !== 'recovery' && <PasswordField mode={mode === 'register' || mode === 'reset' ? mode : 'login'} />}
        {mode === 'reset' && <label className="field">Confirme a nova senha<input type="password" name="confirm" autoComplete="new-password" minLength={8} maxLength={72} required /></label>}
      </ActionForm>
      {mode === 'register' && <p className="small privacy-assurance">Não pedimos dados de acesso ao seu banco. <Link href="/privacidade">Saiba mais na política de privacidade.</Link></p>}
      {mode === 'login' && <div className="stack small"><Link className="text-link" href="/recuperar-senha">Esqueci minha senha</Link><p>Primeira vez aqui? <Link className="text-link" href="/cadastro">Criar conta</Link></p></div>}
      {mode !== 'login' && <Link className="text-link small" href="/login">Voltar para entrar</Link>}
    </div>
  </main>;
}
