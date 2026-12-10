import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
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
        {mode !== 'recovery' && <div className="field">
          <label className="field">{mode === 'reset' ? 'Nova senha' : 'Senha'}
            <input type="password" name="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={mode === 'login' ? undefined : 8} pattern={mode === 'register' ? '(?:[A-Za-z](?:[0-9][A-Za-z])*(?:[0-9])?|[0-9](?:[A-Za-z][0-9])*(?:[A-Za-z])?)' : undefined} aria-describedby={mode === 'login' ? undefined : 'password-help'} maxLength={72} required />
          </label>
          {mode === 'register' && <small id="password-help">Use pelo menos 8 caracteres, alternando letras e números. Ex.: a1b2c3d4.</small>}
          {mode === 'reset' && <small id="password-help">Use pelo menos 8 caracteres.</small>}
        </div>}
        {mode === 'reset' && <label className="field">Confirme a nova senha<input type="password" name="confirm" autoComplete="new-password" minLength={8} maxLength={72} required /></label>}
      </ActionForm>
      {mode === 'login' && <div className="stack small"><Link className="text-link" href="/recuperar-senha">Esqueci minha senha</Link><p>Primeira vez aqui? <Link className="text-link" href="/cadastro">Criar conta</Link></p></div>}
      {mode !== 'login' && <Link className="text-link small" href="/login">Voltar para entrar</Link>}
    </div>
  </main>;
}
