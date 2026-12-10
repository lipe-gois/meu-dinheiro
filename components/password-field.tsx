'use client';

import { useId, useState } from 'react';

type PasswordFieldProps = { mode: 'login' | 'register' | 'reset' };

export function PasswordField({ mode }: PasswordFieldProps) {
  const [password, setPassword] = useState('');
  const id = useId();
  const showRequirements = mode === 'register' || mode === 'reset';
  const requirements = [
    { label: 'Pelo menos 8 caracteres', met: password.length >= 8 },
    { label: 'Pelo menos uma letra', met: /[A-Za-z]/.test(password) },
    { label: 'Pelo menos um número', met: /[0-9]/.test(password) },
    { label: 'Pelo menos um caractere especial', met: /[^A-Za-z0-9\s]/.test(password) },
    { label: 'Sem espaços', met: password.length > 0 && !/\s/.test(password) },
  ];

  return <div className="field">
    <label className="field" htmlFor={id}>{mode === 'reset' ? 'Nova senha' : 'Senha'}
      <input id={id} type="password" name="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        value={password} onChange={(event) => setPassword(event.target.value)} minLength={mode === 'login' ? undefined : 8}
        aria-describedby={showRequirements ? id + '-requirements' : undefined} maxLength={72} required />
    </label>
    {showRequirements && <ul id={id + '-requirements'} className="password-requirements" aria-label="Requisitos da senha">
      {requirements.map(({ label, met }) => <li key={label} data-met={met}>
        <span className="password-requirement-mark" aria-hidden="true">{met ? '✓' : '○'}</span>
        <span>{label}</span>
      </li>)}
    </ul>}
  </div>;
}
